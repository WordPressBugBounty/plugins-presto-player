import { fireEvent, render, screen } from '@testing-library/react';
import * as data from '@wordpress/data';

// Layout only: the real Placeholder can't render under this Jest setup.
jest.mock( '@wordpress/components', () => {
	const Box = ( { children, label, onClick } ) => (
		// eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- stands in for Flex, which takes onClick.
		<div onClick={ onClick }>
			{ label }
			{ children }
		</div>
	);
	return {
		Placeholder: Box,
		Flex: Box,
		FlexItem: Box,
		Spinner: () => null,
		Button: Box,
		MenuItem: Box,
	};
} );
// The media picker pulls in core-data and api-fetch; it isn't under test here.
jest.mock( '../../components/SelectMediaDropdown', () => () => null );
jest.mock( '../../components/VideoIcon', () => () => null );

// The player store registers itself through the `wp.data` global, as in the editor.
global.wp.data = data;
require( '../../../store/player' );
const ProvidersPlaceholder = require( '../ProvidersPlaceholder' ).default;

const isProModalOpen = () => data.select( 'presto-player/player' ).proModal();

const providers = [
	{ id: 'youtube', name: 'YouTube', premium: false, hasAccess: true },
	{ id: 'bunny', name: 'Bunny.net', premium: true, hasAccess: false },
];

describe( 'ProvidersPlaceholder', () => {
	beforeEach( () => {
		data.dispatch( 'presto-player/player' ).setProModal( false );
	} );

	it( 'opens the Pro pop-up from a locked tile instead of throwing', () => {
		const onSelect = jest.fn();
		render(
			<ProvidersPlaceholder providers={ providers } onSelect={ onSelect } />
		);

		expect( () =>
			fireEvent.click( screen.getByText( 'Bunny.net' ) )
		).not.toThrow();

		expect( isProModalOpen() ).toBe( true );
		expect( onSelect ).not.toHaveBeenCalled();
	} );

	it( 'selects a provider the user has access to', () => {
		const onSelect = jest.fn();
		render(
			<ProvidersPlaceholder providers={ providers } onSelect={ onSelect } />
		);

		fireEvent.click( screen.getByText( 'YouTube' ) );

		expect( onSelect ).toHaveBeenCalledWith( 'youtube' );
		expect( isProModalOpen() ).toBe( false );
	} );

	it( 'selects a Pro provider once the user has access', () => {
		const onSelect = jest.fn();
		render(
			<ProvidersPlaceholder
				providers={ [ { ...providers[ 1 ], hasAccess: true } ] }
				onSelect={ onSelect }
			/>
		);

		fireEvent.click( screen.getByText( 'Bunny.net' ) );

		expect( onSelect ).toHaveBeenCalledWith( 'bunny' );
		expect( isProModalOpen() ).toBe( false );
	} );
} );
