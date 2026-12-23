import { render, screen } from '@testing-library/react';

jest.mock( '@/admin/blocks/shared/components/ProBadge', () => () => null, {
	virtual: true,
} );
jest.mock(
	'@/admin/dashboard/hooks/useUpgradeCTA',
	() => jest.requireActual( '../../../dashboard/hooks/useUpgradeCTA' ),
	{ virtual: true }
);
jest.mock(
	'@/admin/dashboard/hooks/proState',
	() => jest.requireActual( '../../../dashboard/hooks/proState' ),
	{ virtual: true }
);

// The modal reads wp.components and wp.data when it loads.
global.wp = {
	components: {
		Modal: ( { children } ) => <div>{ children }</div>,
		Button: ( { href, target, children } ) => (
			<a href={ href } target={ target }>
				{ children }
			</a>
		),
	},
	data: { dispatch: () => ( {} ), useSelect: () => true },
};
const ProUpgradeModal = require( '../ProUpgradeModal' ).default;

describe( 'ProUpgradeModal', () => {
	afterEach( () => {
		delete global.window.prestoPlayer;
	} );

	it( 'asks licensed sites on an older Pro to update it', () => {
		global.window.prestoPlayer = {
			proState: 'active',
			isPremium: true,
			pluginsUrl: 'https://site.test/wp-admin/plugins.php',
		};
		render( <ProUpgradeModal /> );

		expect(
			screen.getByRole( 'heading', { name: 'Update Presto Player Pro' } )
		).toBeInTheDocument();
		expect( screen.queryByText( 'Unlock Presto Player' ) ).toBeNull();
		expect(
			screen.getByText( /needs a newer version of Presto Player Pro/ )
		).toBeInTheDocument();
		const link = screen.getByRole( 'link', { name: 'Go to Plugins' } );
		expect( link ).toHaveAttribute(
			'href',
			'https://site.test/wp-admin/plugins.php'
		);
		expect( link ).toHaveAttribute( 'target', '_self' );
	} );

	it( 'asks users who cannot manage plugins to ask an admin', () => {
		global.window.prestoPlayer = {
			proState: 'active',
			isPremium: true,
			pluginsUrl: '',
		};
		render( <ProUpgradeModal /> );

		expect(
			screen.getByText( /Ask a site admin to update it/ )
		).toBeInTheDocument();
		expect( screen.queryByRole( 'link' ) ).toBeNull();
	} );

	it( 'still offers Upgrade Now when Pro is not installed', () => {
		global.window.prestoPlayer = {
			proState: 'not_installed',
			upgradeLink: 'https://prestoplayer.com/pricing/',
		};
		render( <ProUpgradeModal /> );

		expect(
			screen.getByRole( 'heading', { name: 'Unlock Presto Player' } )
		).toBeInTheDocument();
		expect(
			screen.getByRole( 'link', { name: 'Upgrade Now' } )
		).toHaveAttribute( 'href', 'https://prestoplayer.com/pricing/' );
	} );
} );
