import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import * as components from '@wordpress/components';
import * as element from '@wordpress/element';
import { addQueryArgs } from '@wordpress/url';

const createNotice = jest.fn();

// TracksEditor reads wp.* when the module loads, so it has to exist first.
Object.assign( global.wp, {
	components: {
		...components,
		// Always open. The real one needs a Popover, which does not run in jsdom.
		Dropdown: ( { renderContent } ) => renderContent( { onClose: () => {} } ),
	},
	element,
	url: { addQueryArgs },
	blockEditor: {
		MediaUpload: () => null,
		MediaUploadCheck: ( { children } ) => children,
	},
	data: {
		useSelect: ( callback ) =>
			callback( () => ( {
				getSettings: () => ( { mediaUpload: jest.fn() } ),
			} ) ),
		dispatch: () => ( { createNotice } ),
	},
} );
const TracksEditor = require( '../TracksEditor' ).default;

const GUID = '11111111-2222-3333-4444-555555555555';
const BUNNY_TRACK = {
	label: 'English',
	srcLang: 'en',
	src: `https://vz-test.b-cdn.net/${ GUID }/captions/en.vtt`,
	source: 'bunny',
};
const VIDEO_SRC = `https://vz-test.b-cdn.net/${ GUID }/playlist.m3u8`;
const OTHER_VIDEO_SRC =
	'https://vz-test.b-cdn.net/99999999-2222-3333-4444-555555555555/playlist.m3u8';
// A caption url that doesn't say which video it belongs to.
const NO_GUID_TRACK = {
	...BUNNY_TRACK,
	src: 'https://example.test/captions/en.vtt',
};
const OWN_TRACK = {
	label: 'My file',
	srcLang: 'fr',
	src: 'https://example.test/my-file.vtt',
};
const FORBIDDEN = {
	code: 'rest_forbidden',
	message: 'You do not have permission to do this.',
	data: { status: 403 },
};
// What Pro returns when Bunny.net itself fails: the message is a raw URL.
const bunnyError = ( status ) => ( {
	code: 'error',
	message: `https://video.bunnycdn.com/library/1/videos/${ GUID }: nope`,
	data: { status },
} );

const GENERIC_DELETE_ERROR =
	'Failed to delete caption from Bunny.net. Please try again, or delete it in your Bunny.net dashboard.';
const NOT_FOUND_NOTICE =
	'We could not find this caption on Bunny.net, so it was only removed from this block.';

/**
 * Render the editor.
 *
 * @param {Object}   options            Options.
 * @param {Object}   options.bunny      What Pro sends as prestoPlayerAdmin.bunny.
 * @param {Function} options.record     Answer for this site's own video record.
 * @param {Function} options.bunnyVideo Answer for the video on Bunny.net.
 * @param {Function} options.write      Answer for the delete or the transcribe request.
 * @param {Object}   options.track      The Bunny.net track in the block.
 * @param {string}   options.videoSrc   The url of the block's video.
 * @return {Function} The onChange mock. `setTracks` on it changes the block's tracks.
 */
const setup = ( {
	bunny,
	record = async () => ( { external_id: GUID } ),
	bunnyVideo = async () => ( { captions: [ { srclang: 'en' } ] } ),
	write = async () => ( { success: true } ),
	track = BUNNY_TRACK,
	videoSrc = VIDEO_SRC,
} = {} ) => {
	window.prestoPlayerAdmin = {
		bunny,
		transcriptionEndpoints: {
			transcribe: 'presto-player/v1/transcribe',
			deleteCaption: 'presto-player/v1/captions',
		},
	};
	global.wp.apiFetch = jest.fn( ( { path, method } ) => {
		if ( method ) {
			return write();
		}
		return path.includes( '/bunny/stream/videos/' ) ? bunnyVideo() : record();
	} );

	const onChange = jest.fn();
	const editor = ( tracks ) => (
		<TracksEditor
			tracks={ tracks }
			onChange={ onChange }
			transcribeLanguages={ [ 'en' ] }
			onTranscribeLanguagesChange={ jest.fn() }
			videoId={ 12 }
			videoSrc={ videoSrc }
		/>
	);
	const { rerender } = render( editor( [ track, OWN_TRACK ] ) );
	onChange.setTracks = ( tracks ) => rerender( editor( tracks ) );
	return onChange;
};

const click = ( name ) =>
	fireEvent.click( screen.getByRole( 'button', { name } ) );

const removeBunnyTrack = () => {
	click( 'Edit English' );
	click( 'Remove track' );
	click( 'Remove Track' );
};

describe( 'TracksEditor', () => {
	beforeEach( () => createNotice.mockClear() );

	describe( 'caption permissions', () => {
		it( 'shows both actions when Pro does not send the permissions', () => {
			setup( { bunny: { transcribe_enabled: true } } );
			expect(
				screen.getByRole( 'button', { name: 'Generate' } )
			).toBeInTheDocument();
			click( 'Edit English' );
			expect(
				screen.getByRole( 'button', { name: 'Remove track' } )
			).toBeInTheDocument();
		} );

		it( 'hides Generate when the user cannot generate captions', () => {
			setup( { bunny: { can_transcribe: false, can_delete_captions: true } } );
			expect(
				screen.queryByRole( 'button', { name: 'Generate' } )
			).not.toBeInTheDocument();
			expect(
				screen.queryByText( 'Automatic Captions' )
			).not.toBeInTheDocument();
		} );

		it( 'hides Remove when the user cannot delete captions, for Bunny.net tracks only', () => {
			setup( { bunny: { can_transcribe: false, can_delete_captions: false } } );
			click( 'Edit English' );
			expect(
				screen.queryByRole( 'button', { name: 'Remove track' } )
			).not.toBeInTheDocument();

			click( 'Close' );
			click( 'Edit My file' );
			expect(
				screen.getByRole( 'button', { name: 'Remove track' } )
			).toBeInTheDocument();
		} );

		it( 'lets everyone remove a caption that another video left behind', () => {
			const onChange = setup( {
				bunny: { can_transcribe: false, can_delete_captions: false },
				videoSrc: OTHER_VIDEO_SRC,
			} );
			click( 'Edit English' );
			click( 'Remove track' );
			expect( onChange ).toHaveBeenCalledWith( [ OWN_TRACK ] );
			// It must never delete a caption of the current video.
			expect( global.wp.apiFetch ).not.toHaveBeenCalled();
		} );
	} );

	describe( 'removing a Bunny.net track', () => {
		const reject = ( error ) => () => Promise.reject( error );
		const deletedPaths = () =>
			global.wp.apiFetch.mock.calls
				.filter( ( [ { method } ] ) => method === 'DELETE' )
				.map( ( [ { path } ] ) => path );

		it( 'deletes the caption the track points to, then drops the track', async () => {
			// Neither this site's record nor a filtered srcLang may change what is deleted.
			const track = {
				...BUNNY_TRACK,
				srcLang: 'en',
				src: BUNNY_TRACK.src.replace( 'en.vtt', 'en-auto.vtt' ),
			};
			const onChange = setup( {
				track,
				record: async () => ( { external_id: 'another-video' } ),
			} );
			removeBunnyTrack();
			await waitFor( () =>
				expect( onChange ).toHaveBeenCalledWith( [ OWN_TRACK ] )
			);
			expect( deletedPaths() ).toEqual( [
				`presto-player/v1/captions/${ GUID }/en-auto?type=public`,
			] );
			expect( createNotice ).not.toHaveBeenCalled();
			expect( screen.queryByRole( 'dialog' ) ).not.toBeInTheDocument();
		} );

		it( 'uses the record of this site when the url has no GUID', async () => {
			const onChange = setup( { track: NO_GUID_TRACK } );
			removeBunnyTrack();
			await waitFor( () =>
				expect( onChange ).toHaveBeenCalledWith( [ OWN_TRACK ] )
			);
			expect( deletedPaths() ).toEqual( [
				`presto-player/v1/captions/${ GUID }/en?type=public`,
			] );
		} );

		it( 'keeps tracks that were added while the delete was running', async () => {
			let finish;
			const onChange = setup( {
				write: () => new Promise( ( resolve ) => ( finish = resolve ) ),
			} );
			removeBunnyTrack();
			// The dialog stays open, so the user can't edit the tracks meanwhile.
			fireEvent.click( screen.getByRole( 'button', { name: /close/i } ) );
			expect( screen.getByRole( 'dialog' ) ).toBeInTheDocument();

			const added = { ...OWN_TRACK, label: 'Added' };
			onChange.setTracks( [ added, { ...BUNNY_TRACK }, OWN_TRACK ] );
			finish( { success: true } );
			await waitFor( () =>
				expect( onChange ).toHaveBeenCalledWith( [ added, OWN_TRACK ] )
			);
		} );

		it.each( [
			[
				'the caption is already gone from Bunny.net',
				{
					write: reject( bunnyError( 400 ) ),
					bunnyVideo: async () => ( { captions: [] } ),
				},
			],
			[
				'the whole video is gone from Bunny.net',
				{
					write: reject( bunnyError( 404 ) ),
					bunnyVideo: reject( bunnyError( 404 ) ),
				},
			],
			[
				'this site has no record of the video',
				{
					track: NO_GUID_TRACK,
					record: reject( { code: 'not_found', data: 404 } ),
				},
			],
			[
				'this site does not know the GUID',
				{ track: NO_GUID_TRACK, record: async () => ( {} ) },
			],
		] )( 'drops the track and says so when %s', async ( _case, answers ) => {
			const onChange = setup( answers );
			removeBunnyTrack();
			await waitFor( () =>
				expect( onChange ).toHaveBeenCalledWith( [ OWN_TRACK ] )
			);
			expect( createNotice ).toHaveBeenCalledWith(
				'info',
				NOT_FOUND_NOTICE,
				expect.any( Object )
			);
			expect( screen.queryByRole( 'dialog' ) ).not.toBeInTheDocument();
		} );

		it.each( [
			[
				'the server refuses',
				{ write: reject( FORBIDDEN ) },
				FORBIDDEN.message,
			],
			[
				'Bunny.net fails and still has the caption',
				{ write: reject( bunnyError( 400 ) ) },
				GENERIC_DELETE_ERROR,
			],
			[
				'Bunny.net writes the language in another way',
				{
					write: reject( bunnyError( 400 ) ),
					track: {
						...BUNNY_TRACK,
						srcLang: 'enUS',
						src: BUNNY_TRACK.src.replace( 'en.vtt', 'enUS.vtt' ),
					},
					bunnyVideo: async () => ( { captions: [ { srclang: 'en_US' } ] } ),
				},
				GENERIC_DELETE_ERROR,
			],
		] )( 'keeps the track when %s', async ( _case, answers, message ) => {
			const onChange = setup( answers );
			removeBunnyTrack();
			await waitFor( () =>
				expect( createNotice ).toHaveBeenCalledWith(
					'error',
					message,
					expect.any( Object )
				)
			);
			expect( onChange ).not.toHaveBeenCalled();
			// The dialog would cover the notice.
			expect( screen.queryByRole( 'dialog' ) ).not.toBeInTheDocument();
			expect( console ).toHaveErrored();
		} );

		describe.each( [
			[ 'Bunny.net cannot be reached', bunnyError( 500 ) ],
			[
				'Pro is not active anymore',
				{ code: 'rest_no_route', data: { status: 404 } },
			],
		] )( 'when %s', ( _case, error ) => {
			const fail = async () => {
				const onChange = setup( {
					write: reject( error ),
					bunnyVideo: reject( error ),
				} );
				removeBunnyTrack();
				await screen.findByText( /We could not delete this caption/ );
				expect( onChange ).not.toHaveBeenCalled();
				expect( console ).toHaveErrored();
				return onChange;
			};

			it( 'can remove the track from the block only', async () => {
				const onChange = await fail();
				click( 'Remove from this block only' );
				expect( onChange ).toHaveBeenCalledWith( [ OWN_TRACK ] );
				expect( screen.queryByRole( 'dialog' ) ).not.toBeInTheDocument();
			} );

			it( 'keeps the track on Cancel, and starts over the next time', async () => {
				const onChange = await fail();
				click( 'Cancel' );
				expect( onChange ).not.toHaveBeenCalled();
				click( 'Edit English' );
				click( 'Remove track' );
				expect(
					screen.getByText( /will also delete it from the Bunny.net/ )
				).toBeInTheDocument();
			} );
		} );
	} );

	describe( 'generating captions', () => {
		const generate = async ( error ) => {
			setup( { write: () => Promise.reject( error ) } );
			click( 'Generate' );
			click( 'Confirm & Generate' );
			await screen.findByText( 'Caption Generation Failed' );
			expect( console ).toHaveErrored();
		};

		it( 'shows the server message and no retry when the server refuses', async () => {
			await generate( FORBIDDEN );
			expect( screen.getByText( FORBIDDEN.message ) ).toBeInTheDocument();
			expect(
				screen.queryByRole( 'button', { name: 'Try Again' } )
			).not.toBeInTheDocument();
		} );

		it( 'keeps the generic message and the retry for any other error', async () => {
			await generate( bunnyError( 500 ) );
			expect(
				screen.getByText(
					/We couldn't process your caption generation request/
				)
			).toBeInTheDocument();
			expect(
				screen.getByRole( 'button', { name: 'Try Again' } )
			).toBeInTheDocument();
		} );
	} );
} );
