import { renderHook } from '@testing-library/react-hooks';
import useUpgradeCTA from '../useUpgradeCTA';
import { PRO_STATES } from '../proState';

const ACTIVATE_URL =
	'https://site.test/wp-admin/plugins.php?action=activate&plugin=presto-player-pro%2Fpresto-player-pro.php&_wpnonce=abc';

const setState = ( proState, extra = {} ) => {
	global.window.prestoPlayer = {
		proState,
		upgradeLink: 'https://prestoplayer.com/pricing/',
		renewLink: 'https://my.prestomade.com/my-account/',
		dashboardUrl: 'admin.php?page=presto-dashboard',
		pluginsUrl: 'https://site.test/wp-admin/plugins.php',
		...extra,
	};
};

const button = { currentTarget: { tagName: 'BUTTON' } };

describe( 'useUpgradeCTA per Pro state', () => {
	let originalLocation;
	let originalOpen;

	beforeEach( () => {
		originalLocation = window.location;
		originalOpen = window.open;
		delete window.location;
		window.location = { href: '' };
		window.open = jest.fn();
	} );

	afterEach( () => {
		window.location = originalLocation;
		window.open = originalOpen;
		delete global.window.prestoPlayer;
	} );

	it( 'expired: one Renew action, in a new tab', () => {
		setState( PRO_STATES.EXPIRED, {
			isProPluginActive: true,
			hasLicenseKey: true,
		} );
		const { result } = renderHook( () => useUpgradeCTA() );

		expect( result.current.label ).toBe( 'Renew Now' );
		expect( result.current.target ).toBe( '_blank' );
		expect( result.current.isLicenseInvalid ).toBe( true );
		expect( result.current.isProUnlicensed ).toBe( true );

		result.current.onClick( button );
		expect( window.open ).toHaveBeenCalledWith(
			'https://my.prestomade.com/my-account/',
			'_blank',
			'noopener noreferrer'
		);
	} );

	it( 'expired: also links to the license tab, in-app when routed', () => {
		setState( PRO_STATES.EXPIRED, {
			isProPluginActive: true,
			hasLicenseKey: true,
		} );
		const history = { push: jest.fn() };
		const { result } = renderHook( () => useUpgradeCTA( history ) );
		const event = { preventDefault: jest.fn() };

		expect( result.current.showLicenseLink ).toBe( true );
		expect( result.current.licenseLinkLabel ).toBe( 'Change license key' );

		result.current.openLicense( event );
		expect( event.preventDefault ).toHaveBeenCalled();
		expect( history.push ).toHaveBeenCalledWith( {
			tab: 'Settings',
			section: 'license',
		} );
	} );

	it( 'no key: no extra license link, the main action is the license tab', () => {
		setState( PRO_STATES.NO_KEY, { isProPluginActive: true } );
		const { result } = renderHook( () => useUpgradeCTA() );

		expect( result.current.showLicenseLink ).toBe( false );
	} );

	it( 'inactive: Activate Pro goes to the activation link in this tab', () => {
		setState( PRO_STATES.INACTIVE, { proActivateUrl: ACTIVATE_URL } );
		const { result } = renderHook( () => useUpgradeCTA() );

		expect( result.current.label ).toBe( 'Activate Pro' );
		expect( result.current.target ).toBe( '_self' );
		expect( result.current.showButton ).toBe( true );
		expect( result.current.isProUnlicensed ).toBe( false );

		result.current.onClick( button );
		expect( window.location.href ).toBe( ACTIVATE_URL );
		expect( window.open ).not.toHaveBeenCalled();
	} );

	it( 'inactive without the capability: no button, and a click does nothing', () => {
		setState( PRO_STATES.INACTIVE );
		const { result } = renderHook( () => useUpgradeCTA() );

		expect( result.current.showButton ).toBe( false );

		result.current.onClick( button );
		expect( window.location.href ).toBe( '' );
		expect( window.open ).not.toHaveBeenCalled();
	} );

	it( 'no key: the license tab, through the SPA router when there is one', () => {
		setState( PRO_STATES.NO_KEY, { isProPluginActive: true } );
		const history = { push: jest.fn() };
		const { result } = renderHook( () => useUpgradeCTA( history ) );
		const e = { preventDefault: jest.fn(), currentTarget: { tagName: 'A' } };

		result.current.onClick( e );

		expect( e.preventDefault ).toHaveBeenCalled();
		expect( history.push ).toHaveBeenCalledWith( {
			tab: 'Settings',
			section: 'license',
		} );
	} );

	it( 'incompatible: the Plugins screen in this tab', () => {
		setState( PRO_STATES.INCOMPATIBLE, { isProPluginActive: true } );
		const { result } = renderHook( () => useUpgradeCTA() );

		result.current.onClick( button );
		expect( window.location.href ).toBe(
			'https://site.test/wp-admin/plugins.php'
		);
	} );

	it( 'leaves the navigation to a link that has its own href', () => {
		setState( PRO_STATES.INACTIVE, { proActivateUrl: ACTIVATE_URL } );
		const { result } = renderHook( () => useUpgradeCTA() );

		result.current.onClick( { currentTarget: { tagName: 'A' } } );

		expect( window.location.href ).toBe( '' );
		expect( window.open ).not.toHaveBeenCalled();
	} );

	it( 'active: nothing to show', () => {
		setState( PRO_STATES.ACTIVE, { isPremium: true } );
		const { result } = renderHook( () => useUpgradeCTA() );

		expect( result.current.isPremium ).toBe( true );
		expect( result.current.showButton ).toBe( false );
	} );
} );
