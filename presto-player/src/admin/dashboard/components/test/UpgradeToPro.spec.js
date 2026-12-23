import { render, screen } from '@testing-library/react';
import UpgradeToPro from '../UpgradeToPro';
import { PRO_STATES } from '../../hooks/proState';

jest.mock( '../../router/router', () => ( {
	useHistory: () => ( { push: jest.fn() } ),
} ) );
jest.mock( '../../hooks/usePromotion', () => ( {
	__esModule: true,
	default: () => ( { content: null } ),
	formatTimeLeft: () => '',
} ) );

const setState = ( proState, extra = {} ) => {
	global.window.prestoPlayer = {
		proState,
		upgradeLink: 'https://prestoplayer.com/pricing/',
		renewLink: 'https://my.prestomade.com/my-account/',
		...extra,
	};
};

describe( 'UpgradeToPro', () => {
	afterEach( () => {
		delete global.window.prestoPlayer;
	} );

	it( 'shows Activate Pro to users who can activate plugins', () => {
		setState( PRO_STATES.INACTIVE, {
			proActivateUrl:
				'https://site.test/wp-admin/plugins.php?action=activate&plugin=x&_wpnonce=y',
		} );
		render( <UpgradeToPro /> );

		expect(
			screen.getByRole( 'button', { name: 'Activate Pro' } )
		).toBeInTheDocument();
	} );

	it( 'says who can act instead of a blank button when the user cannot', () => {
		setState( PRO_STATES.INACTIVE, { proActivateUrl: '' } );
		render( <UpgradeToPro /> );

		expect( screen.queryByRole( 'button' ) ).toBeNull();
		expect(
			screen.getByText(
				'Presto Player Pro is installed but inactive. Ask a site admin to activate it.'
			)
		).toBeInTheDocument();
	} );
} );
