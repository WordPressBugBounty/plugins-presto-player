import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { toast } from '@bsf/force-ui';
import apiFetch from '@wordpress/api-fetch';
import Onboarding from '../Onboarding';

jest.mock( '@wordpress/api-fetch' );
jest.mock( '@bsf/force-ui', () => ( {
	...jest.requireActual( '@bsf/force-ui' ),
	toast: { error: jest.fn() },
} ) );

const consentLabel =
	/Get Presto Player updates by email and share plugin usage data/;
const savePath = '/presto-player/v1/onboarding/save-user-info';

beforeEach( () => {
	apiFetch.mockReset();
	toast.error.mockReset();
	apiFetch.mockResolvedValue( { success: true } );
	window.prestoPlayer = {
		currentUser: {
			first_name: 'Test',
			last_name: 'Admin',
			user_email: 'admin@example.org',
		},
	};
	render( <Onboarding /> );
	fireEvent.click(
		screen.getByRole( 'button', { name: "Let's Get Started" } )
	);
} );

afterEach( () => {
	delete window.prestoPlayer;
} );

it( 'starts with one checked choice and submits it for email and usage sharing', async () => {
	expect( screen.getAllByRole( 'checkbox' ) ).toHaveLength( 1 );
	expect(
		screen.getByRole( 'checkbox', { name: consentLabel } )
	).toBeChecked();

	fireEvent.click( screen.getByRole( 'button', { name: 'Continue' } ) );

	await waitFor( () =>
		expect(
			screen.queryByRole( 'checkbox', { name: consentLabel } )
		).toBeNull()
	);
	expect( apiFetch ).toHaveBeenCalledTimes( 1 );
	expect( apiFetch ).toHaveBeenCalledWith( {
		path: savePath,
		method: 'POST',
		data: {
			firstName: 'Test',
			lastName: 'Admin',
			email: 'admin@example.org',
			subscribe: true,
			usageOptIn: true,
		},
	} );
} );

it.each( [ 'Continue', 'Skip' ] )(
	'submits both choices as false without contact details when using %s to opt out',
	async ( action ) => {
		if ( action === 'Continue' ) {
			fireEvent.click( screen.getByRole( 'checkbox', { name: consentLabel } ) );
		}

		fireEvent.click( screen.getByRole( 'button', { name: action } ) );

		await waitFor( () =>
			expect(
				screen.queryByRole( 'checkbox', { name: consentLabel } )
			).toBeNull()
		);
		expect( apiFetch ).toHaveBeenCalledTimes( 1 );
		expect( apiFetch ).toHaveBeenCalledWith( {
			path: savePath,
			method: 'POST',
			data: { subscribe: false, usageOptIn: false },
		} );
	}
);

it( 'moves forward on Skip if the site cannot save the opt-out', async () => {
	apiFetch.mockRejectedValueOnce( new Error( 'Unavailable' ) );
	fireEvent.click( screen.getByRole( 'button', { name: 'Skip' } ) );

	await waitFor( () =>
		expect(
			screen.queryByRole( 'checkbox', { name: consentLabel } )
		).toBeNull()
	);
	expect( toast.error ).not.toHaveBeenCalled();
	expect( apiFetch ).toHaveBeenCalledTimes( 1 );
} );

it( 'shows the reason from the site and stays put when Continue cannot save', async () => {
	apiFetch.mockRejectedValueOnce( {
		message: 'A valid email is required to subscribe.',
	} );
	fireEvent.click( screen.getByRole( 'button', { name: 'Continue' } ) );

	await waitFor( () =>
		expect( toast.error ).toHaveBeenCalledWith(
			'Error!',
			expect.objectContaining( {
				description: 'A valid email is required to subscribe.',
			} )
		)
	);
	expect(
		screen.getByRole( 'checkbox', { name: consentLabel } )
	).toBeInTheDocument();
} );
