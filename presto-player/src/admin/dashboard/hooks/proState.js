import { __ } from '@wordpress/i18n';

/**
 * Where the site stands with Presto Player Pro. Mirrors the PHP
 * `PrestoPlayer\Support\ProState`, which localizes it as `proState`.
 */
export const PRO_STATES = Object.freeze( {
	NOT_INSTALLED: 'not_installed',
	INACTIVE: 'inactive',
	NO_KEY: 'no_key',
	EXPIRED: 'expired',
	INCOMPATIBLE: 'incompatible',
	ACTIVE: 'active',
} );

/**
 * The Pro state from the localized script data.
 *
 * Data without `proState` (a filter dropped it, or an old cached page) only
 * has the boolean flags, so fall back to what those can tell.
 *
 * @param {Object} data Localized `prestoPlayer` data.
 * @return {string} One of PRO_STATES.
 */
export const getProState = ( data = {} ) => {
	if ( data.proState ) {
		return data.proState;
	}
	if ( data.isPremium ) {
		return PRO_STATES.ACTIVE;
	}
	if ( ! data.isProPluginActive ) {
		return PRO_STATES.NOT_INSTALLED;
	}
	return data.hasLicenseKey ? PRO_STATES.EXPIRED : PRO_STATES.NO_KEY;
};

/**
 * Links the Pro CTAs point to.
 *
 * @param {Object} data Localized `prestoPlayer` data.
 * @return {Object} Links.
 */
export const getProLinks = ( data = {} ) => {
	const dashboardUrl = data.dashboardUrl || 'admin.php?page=presto-dashboard';
	return {
		pricing:
			data.upgradeLink ||
			data.upgrade_link ||
			'https://prestoplayer.com/pricing/',
		renew: data.renewLink || 'https://my.prestomade.com/my-account/',
		license: `${ dashboardUrl }&tab=Settings&section=license`,
		// '' means this user can't open the Plugins screen.
		plugins: data.pluginsUrl ?? 'plugins.php',
		activate: data.proActivateUrl || '',
	};
};

/**
 * The one message and action for each Pro state.
 *
 * `label` and `href` are empty when there is nothing this user can do, for
 * example Pro is inactive and they can't activate plugins.
 *
 * @param {Object} data Localized `prestoPlayer` data.
 * @return {Object} `{ state, message, label, href, external }`.
 */
export const getProCTA = ( data = {} ) => {
	const state = getProState( data );
	if ( state === PRO_STATES.ACTIVE ) {
		return { state, message: '', label: '', href: '', external: false };
	}

	const links = getProLinks( data );
	switch ( state ) {
		case PRO_STATES.INACTIVE:
			return {
				state,
				message: links.activate
					? __(
							'Presto Player Pro is installed but inactive.',
							'presto-player'
					  )
					: __(
							'Presto Player Pro is installed but inactive. Ask a site admin to activate it.',
							'presto-player'
					  ),
				label: links.activate ? __( 'Activate Pro', 'presto-player' ) : '',
				href: links.activate,
				external: false,
			};

		case PRO_STATES.NO_KEY:
			return {
				state,
				message: __( "Your Pro license isn't activated yet.", 'presto-player' ),
				label: __( 'Activate License', 'presto-player' ),
				href: links.license,
				external: false,
			};

		case PRO_STATES.EXPIRED:
			return {
				state,
				message: __(
					'Your Presto Player Pro license has expired. Please renew to restore Pro Features, Premium Support & Automatic Plugin Updates.',
					'presto-player'
				),
				label: __( 'Renew Now', 'presto-player' ),
				href: links.renew,
				external: true,
			};

		case PRO_STATES.INCOMPATIBLE:
			return {
				state,
				message: links.plugins
					? __(
							"Presto Player Pro can't run with this version of Presto Player. Update both plugins.",
							'presto-player'
					  )
					: __(
							"Presto Player Pro can't run with this version of Presto Player. Ask a site admin to update both plugins.",
							'presto-player'
					  ),
				label: links.plugins ? __( 'Go to Plugins', 'presto-player' ) : '',
				href: links.plugins,
				external: false,
			};

		default:
			return {
				state: PRO_STATES.NOT_INSTALLED,
				message: __( 'Ready to go beyond free plan?', 'presto-player' ),
				label: __( 'Upgrade Now', 'presto-player' ),
				href: links.pricing,
				external: true,
			};
	}
};
