import { __ } from '@wordpress/i18n';
import { PRO_STATES, getProCTA, getProLinks } from './proState';

/**
 * Returns the CTA copy + click handler for the in-app pro-gate surfaces,
 * one per Pro state (see `getProCTA`):
 *
 *   not installed → "Upgrade Now"      → external pricing
 *   inactive      → "Activate Pro"     → WordPress activation link (no button without the capability)
 *   no key        → "Activate License" → in-app license tab
 *   expired       → "Renew Now"        → external renewal page
 *   incompatible  → "Go to Plugins"    → Plugins screen
 *   licensed      → caller should hide the CTA
 *
 * Pass the dashboard's `history` so SPA callers soft-navigate; non-SPA callers
 * (e.g. the block-editor modal) omit it and get a hard navigation to the same URL.
 *
 * @param {Object} [history] Dashboard router history.
 * @return {Object} CTA copy, link, flags and click handler.
 */
const useUpgradeCTA = ( history ) => {
	const data = window?.prestoPlayer || {};
	const { state, message, label, href, external } = getProCTA( data );
	const links = getProLinks( data );

	const isPremium = state === PRO_STATES.ACTIVE;
	// The Pro plugin runs but isn't licensed.
	const isProUnlicensed = [
		PRO_STATES.NO_KEY,
		PRO_STATES.EXPIRED,
		PRO_STATES.INCOMPATIBLE,
	].includes( state );

	// In the dashboard, open the license tab without a page load.
	const openLicense = ( e ) => {
		if ( history?.push ) {
			e?.preventDefault?.();
			history.push( { tab: 'Settings', section: 'license' } );
		}
	};

	const onClick = ( e ) => {
		if ( state === PRO_STATES.NO_KEY && history?.push ) {
			openLicense( e );
			return;
		}
		// A link already goes to its own href, in a new tab when it should.
		// Acting here too would open the page twice.
		if ( e?.currentTarget?.tagName === 'A' || ! href ) {
			return;
		}
		if ( external ) {
			window.open( href, '_blank', 'noopener noreferrer' );
			return;
		}
		window.location.href = href;
	};

	return {
		state,
		message,
		label,
		href,
		external,
		target: external ? '_blank' : '_self',
		rel: external ? 'noopener noreferrer' : undefined,
		showButton: !! ( label && href ),
		onClick,
		isPremium,
		isProUnlicensed,
		isLicenseInvalid: state === PRO_STATES.EXPIRED,
		// A key that fails the check may be wrong or revoked, not expired:
		// also offer the license tab to enter another one.
		showLicenseLink: state === PRO_STATES.EXPIRED,
		licenseLinkLabel: __( 'Change license key', 'presto-player' ),
		openLicense,
		isProPluginActive: !! data.isProPluginActive,
		hasLicenseKey: !! data.hasLicenseKey,
		licenseSettingsHref: links.license,
		externalUpgradeLink: links.pricing,
		renewLink: links.renew,
	};
};

export default useUpgradeCTA;
