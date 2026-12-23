import { PRO_STATES, getProCTA, getProState } from '../proState';

const LINKS = {
	upgradeLink: 'https://prestoplayer.com/pricing/',
	renewLink: 'https://my.prestomade.com/my-account/',
	dashboardUrl: 'https://site.test/wp-admin/admin.php?page=presto-dashboard',
	pluginsUrl: 'https://site.test/wp-admin/plugins.php',
};
const ACTIVATE_URL =
	'https://site.test/wp-admin/plugins.php?action=activate&plugin=presto-player-pro%2Fpresto-player-pro.php&_wpnonce=abc';

describe( 'getProState', () => {
	it( 'uses the state the server resolved', () => {
		expect(
			getProState( {
				proState: PRO_STATES.INACTIVE,
				isProPluginActive: false,
			} )
		).toBe( PRO_STATES.INACTIVE );
	} );

	it.each( [
		[ {}, PRO_STATES.NOT_INSTALLED ],
		[ { isPremium: true, isProPluginActive: true }, PRO_STATES.ACTIVE ],
		[ { isProPluginActive: true }, PRO_STATES.NO_KEY ],
		[ { isProPluginActive: true, hasLicenseKey: true }, PRO_STATES.EXPIRED ],
	] )( 'falls back to the old flags: %j', ( data, expected ) => {
		expect( getProState( data ) ).toBe( expected );
	} );
} );

describe( 'getProCTA', () => {
	it( 'sends sites without Pro to pricing', () => {
		expect( getProCTA( LINKS ) ).toEqual( {
			state: PRO_STATES.NOT_INSTALLED,
			message: 'Ready to go beyond free plan?',
			label: 'Upgrade Now',
			href: LINKS.upgradeLink,
			external: true,
		} );
	} );

	it( 'offers to activate an installed, inactive Pro', () => {
		expect(
			getProCTA( {
				...LINKS,
				proState: PRO_STATES.INACTIVE,
				proActivateUrl: ACTIVATE_URL,
			} )
		).toEqual( {
			state: PRO_STATES.INACTIVE,
			message: 'Presto Player Pro is installed but inactive.',
			label: 'Activate Pro',
			href: ACTIVATE_URL,
			external: false,
		} );
	} );

	it( 'has no action for users who cannot activate plugins', () => {
		const cta = getProCTA( { ...LINKS, proState: PRO_STATES.INACTIVE } );

		expect( cta.message ).toBe(
			'Presto Player Pro is installed but inactive. Ask a site admin to activate it.'
		);
		expect( cta.label ).toBe( '' );
		expect( cta.href ).toBe( '' );
	} );

	it( 'sends a site with no key to the license tab', () => {
		expect(
			getProCTA( { ...LINKS, proState: PRO_STATES.NO_KEY } )
		).toMatchObject( {
			label: 'Activate License',
			href: `${ LINKS.dashboardUrl }&tab=Settings&section=license`,
			external: false,
		} );
	} );

	it( 'asks an expired site to renew, in a new tab', () => {
		expect(
			getProCTA( { ...LINKS, proState: PRO_STATES.EXPIRED } )
		).toMatchObject( {
			label: 'Renew Now',
			href: LINKS.renewLink,
			external: true,
		} );
	} );

	it( 'sends an incompatible Pro to the Plugins screen', () => {
		expect(
			getProCTA( { ...LINKS, proState: PRO_STATES.INCOMPATIBLE } )
		).toMatchObject( {
			label: 'Go to Plugins',
			href: LINKS.pluginsUrl,
			external: false,
		} );
	} );

	it( 'asks users who cannot manage plugins to ask an admin', () => {
		const cta = getProCTA( {
			...LINKS,
			pluginsUrl: '',
			proState: PRO_STATES.INCOMPATIBLE,
		} );

		expect( cta.message ).toBe(
			"Presto Player Pro can't run with this version of Presto Player. Ask a site admin to update both plugins."
		);
		expect( cta.label ).toBe( '' );
		expect( cta.href ).toBe( '' );
	} );

	it( 'has nothing to offer a licensed site', () => {
		expect(
			getProCTA( { ...LINKS, proState: PRO_STATES.ACTIVE } )
		).toMatchObject( { message: '', label: '', href: '' } );
	} );

	it( 'treats an unknown state as Pro not installed', () => {
		expect( getProCTA( { ...LINKS, proState: 'nope' } ).state ).toBe(
			PRO_STATES.NOT_INSTALLED
		);
	} );
} );
