<?php
/**
 * Where the site stands with Presto Player Pro.
 *
 * @package PrestoPlayer
 * @subpackage Support
 */

namespace PrestoPlayer\Support;

use PrestoPlayer\Plugin;
use PrestoPlayer\Services\License\License;

/**
 * One Pro state that every Pro CTA, placeholder and front-end note reads,
 * so "inactive", "no key" and "expired" each get their own message and
 * action instead of all looking like "never bought".
 */
class ProState {

	const NOT_INSTALLED = 'not_installed';
	const INACTIVE      = 'inactive';
	const NO_KEY        = 'no_key';
	const EXPIRED       = 'expired';
	const INCOMPATIBLE  = 'incompatible';
	const ACTIVE        = 'active';

	/**
	 * Where Pro normally lives.
	 *
	 * @var string
	 */
	const PLUGIN_FILE = 'presto-player-pro/presto-player-pro.php';

	/**
	 * Per-request memo of the resolved state.
	 *
	 * @var string|null
	 */
	private static $state = null;

	/**
	 * The current Pro state, worked out once per request.
	 *
	 * @return string One of the class constants.
	 */
	public static function get() {
		if ( null === self::$state ) {
			self::$state = self::resolve( self::facts() );
		}
		return self::$state;
	}

	/**
	 * Forget the memoized state (tests, or a license change mid-request).
	 *
	 * @return void
	 */
	public static function flush() {
		self::$state = null;
	}

	/**
	 * Map the facts about Pro to a state.
	 *
	 * @param array<string, bool> $facts Keys: is_pro, pro_loaded, enabled, vip, has_key, license_active, installed.
	 * @return string
	 */
	public static function resolve( array $facts ) {
		$facts = wp_parse_args(
			$facts,
			array(
				'is_pro'         => false,
				'pro_loaded'     => false,
				'enabled'        => false,
				'vip'            => false,
				'has_key'        => false,
				'license_active' => false,
				'installed'      => false,
			)
		);

		if ( $facts['is_pro'] ) {
			return self::ACTIVE;
		}
		if ( ! $facts['pro_loaded'] ) {
			return $facts['installed'] ? self::INACTIVE : self::NOT_INSTALLED;
		}
		return self::loadedState( $facts );
	}

	/**
	 * Pro is running but not licensed: say why.
	 *
	 * VIP builds have no license to fix. A stored key passes Pro's own
	 * license gate. In both cases, if Pro still didn't load its components,
	 * or loaded them with a valid key but isn't Pro, only its version gate
	 * is left. Expired means Pro loaded with a key that is no longer valid:
	 * Pro's registerProComponents() checks only that a key is stored, not
	 * that it is valid, so an expired key still loads its components.
	 *
	 * @param array<string, bool> $facts See resolve().
	 * @return string
	 */
	private static function loadedState( array $facts ) {
		if ( ! $facts['vip'] && ! $facts['has_key'] ) {
			return self::NO_KEY;
		}
		$expired = ! $facts['vip'] && $facts['enabled'] && ! $facts['license_active'];
		return $expired ? self::EXPIRED : self::INCOMPATIBLE;
	}

	/**
	 * Gather the facts resolve() maps.
	 *
	 * @return array<string, bool>
	 */
	private static function facts() {
		$pro_loaded = class_exists( '\PrestoPlayer\Pro\Plugin' );

		return array(
			'is_pro'         => Plugin::isPro(),
			'pro_loaded'     => $pro_loaded,
			'enabled'        => self::isLoaded(),
			'vip'            => $pro_loaded && ! class_exists( '\PrestoPlayer\Pro\Services\License\License' ),
			'has_key'        => License::hasKey(),
			'license_active' => License::isActive(),
			'installed'      => $pro_loaded || '' !== self::pluginFile(),
		);
	}

	/**
	 * Whether Pro loaded its components (blocks, Bunny, playlists).
	 *
	 * Pro defines PRESTO_PLAYER_PRO_ENABLED once a license key is stored and
	 * its version checks pass, and registers its blocks at the same point. It
	 * does not check that the key is still valid, so an expired license still
	 * loads. Front-end rendering uses this, so shortcodes and Media Hub items
	 * follow the same rule as the blocks.
	 *
	 * @return bool
	 */
	public static function isLoaded() {
		return defined( 'PRESTO_PLAYER_PRO_ENABLED' );
	}

	/**
	 * Whether Pro loaded its components and ships the given block class.
	 *
	 * Older Pro releases load without some blocks (the playlist came later),
	 * so check the class too before using it.
	 *
	 * @param string $class_name Fully qualified Pro block class.
	 * @return bool
	 */
	public static function hasBlock( $class_name ) {
		return self::isLoaded() && class_exists( $class_name );
	}

	/**
	 * Pro's plugin file if it is installed, else ''.
	 *
	 * @return string
	 */
	public static function pluginFile() {
		if ( ! function_exists( 'get_plugins' ) ) {
			require_once ABSPATH . 'wp-admin/includes/plugin.php';
		}

		$plugins = get_plugins();
		if ( isset( $plugins[ self::PLUGIN_FILE ] ) ) {
			return self::PLUGIN_FILE;
		}

		// Installed under another folder name, e.g. from a renamed zip.
		$matches = array_keys( wp_list_filter( $plugins, array( 'TextDomain' => 'presto-player-pro' ) ) );
		return (string) reset( $matches );
	}

	/**
	 * Link that activates Pro, for users allowed to do it. Else ''.
	 *
	 * @return string
	 */
	public static function activateUrl() {
		if ( self::INACTIVE !== self::get() || ! current_user_can( 'activate_plugins' ) ) {
			return '';
		}
		return self::activationLink( self::pluginFile() );
	}

	/**
	 * WordPress's own activation link for a plugin file.
	 *
	 * Built with add_query_arg() rather than wp_nonce_url(), which escapes
	 * `&` to `&amp;` for HTML output; this URL goes to JavaScript.
	 *
	 * @param string $file Plugin file, relative to the plugins folder.
	 * @return string
	 */
	public static function activationLink( $file ) {
		return add_query_arg(
			array(
				'action'   => 'activate',
				'plugin'   => rawurlencode( $file ),
				'_wpnonce' => wp_create_nonce( 'activate-plugin_' . $file ),
			),
			self_admin_url( 'plugins.php' )
		);
	}

	/**
	 * Note shown where Pro content can't render. Visitors see nothing.
	 *
	 * @return string
	 */
	public static function notice() {
		return current_user_can( 'edit_posts' )
			? '<p>' . esc_html__( 'Presto Player Pro is required to show this content.', 'presto-player' ) . '</p>'
			: '';
	}

	/**
	 * Pro state data for the dashboard and block editor scripts.
	 *
	 * Admin only: it includes an activation link with a nonce.
	 *
	 * @return array<string, string|bool>
	 */
	public static function scriptData() {
		return array(
			'proState'       => self::get(),
			'proActivateUrl' => self::activateUrl(),
			'renewLink'      => License::renewUrl(),
			'upgradeLink'    => License::pricingUrl(),
			// The Plugins screen needs activate_plugins; others get no link.
			'pluginsUrl'     => current_user_can( 'activate_plugins' ) ? self_admin_url( 'plugins.php' ) : '',
		);
	}
}
