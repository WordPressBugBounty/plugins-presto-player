import { render, screen } from '@testing-library/react';
import ProGate from '../ProGate';
import { PRO_STATES } from '../../../../hooks/proState';

const setState = ( proState, extra = {} ) => {
	global.window.prestoPlayer = {
		proState,
		upgradeLink: 'https://prestoplayer.com/pricing/',
		renewLink: 'https://my.prestomade.com/my-account/',
		dashboardUrl: 'admin.php?page=presto-dashboard',
		...extra,
	};
};

const renderGate = () =>
	render(
		<ProGate
			enabled={ false }
			title="Bunny.net"
			description="Serve video through Bunny.net."
		>
			<p>Settings</p>
		</ProGate>
	);

describe( 'ProGate', () => {
	afterEach( () => {
		delete global.window.prestoPlayer;
	} );

	it( 'shows one Renew action when the license expired', () => {
		setState( PRO_STATES.EXPIRED, {
			isProPluginActive: true,
			hasLicenseKey: true,
		} );
		renderGate();

		const link = screen.getByRole( 'link', { name: 'Renew Now' } );
		expect( link ).toHaveAttribute(
			'href',
			'https://my.prestomade.com/my-account/'
		);
		expect( link ).toHaveAttribute( 'target', '_blank' );
		expect( screen.queryByText( 'Activate License' ) ).toBeNull();
		// The key may be wrong or revoked, so the license tab stays reachable.
		expect(
			screen.getByRole( 'link', { name: 'Change license key' } )
		).toHaveAttribute(
			'href',
			'admin.php?page=presto-dashboard&tab=Settings&section=license'
		);
		expect( screen.getAllByRole( 'link' ) ).toHaveLength( 2 );
	} );

	it( 'offers Activate Pro when Pro is installed but inactive', () => {
		setState( PRO_STATES.INACTIVE, {
			proActivateUrl:
				'https://site.test/wp-admin/plugins.php?action=activate&plugin=x&_wpnonce=y',
		} );
		renderGate();

		expect(
			screen.getByText( 'Presto Player Pro is installed but inactive.' )
		).toBeInTheDocument();
		expect(
			screen.getByRole( 'link', { name: 'Activate Pro' } )
		).toHaveAttribute( 'target', '_self' );
		expect( screen.queryByText( 'Upgrade Now' ) ).toBeNull();
	} );

	it( 'explains, without a button, when the user cannot activate Pro', () => {
		setState( PRO_STATES.INACTIVE );
		renderGate();

		expect(
			screen.getByText(
				'Presto Player Pro is installed but inactive. Ask a site admin to activate it.'
			)
		).toBeInTheDocument();
		expect( screen.queryAllByRole( 'link' ) ).toHaveLength( 0 );
	} );

	it( 'keeps Upgrade Now for sites without Pro', () => {
		setState( PRO_STATES.NOT_INSTALLED );
		renderGate();

		expect(
			screen.getByRole( 'link', { name: 'Upgrade Now' } )
		).toHaveAttribute( 'href', 'https://prestoplayer.com/pricing/' );
	} );

	it( 'renders the settings when Pro is licensed', () => {
		setState( PRO_STATES.ACTIVE );
		render(
			<ProGate enabled title="t" description="d">
				<p>Settings</p>
			</ProGate>
		);

		expect( screen.getByText( 'Settings' ) ).toBeInTheDocument();
		expect( screen.queryAllByRole( 'link' ) ).toHaveLength( 0 );
	} );
} );
