/**
 * Pro builds every Bunny.net caption url as `/{video guid}/captions/{language}.vtt`
 */
const CAPTION_URL =
	/\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\/captions\/([^/?#]+)\.vtt/i;

/**
 * Check if a track is from Bunny.net stream library
 * Uses explicit source flag set by server-side code for robust detection
 *
 * @param {Object} track The caption track object.
 * @return {boolean} True when the track comes from Bunny.net.
 */
export const isBunnyNetCaption = ( track ) => track?.source === 'bunny';

/**
 * Read which Bunny.net caption a track points to
 *
 * The url is the safest source: the block can hold a track from another video, and
 * a site can change `srcLang` with the `presto_player_bunny_caption_formatted` filter.
 *
 * @param {Object} track The caption track object.
 * @return {{guid: (string|undefined), language: (string|undefined)}} The video GUID and caption language.
 */
export const getBunnyNetCaption = ( track ) => {
	const [ , guid, language ] = track?.src?.match( CAPTION_URL ) || [];
	return { guid, language: language || track?.srcLang };
};

/**
 * Check if a Bunny.net track was left behind by another video
 *
 * @param {Object} track    The caption track object.
 * @param {string} videoSrc The url of the block's current video.
 * @return {boolean} True only when both are known and don't match.
 */
export const isFromAnotherVideo = ( track, videoSrc ) => {
	const { guid } = getBunnyNetCaption( track );
	return (
		!! guid &&
		!! videoSrc &&
		! videoSrc.toLowerCase().includes( guid.toLowerCase() )
	);
};

/**
 * Check if two caption languages are the same on Bunny.net
 *
 * Pro removes characters such as "_" from the language, Bunny.net's own list has them.
 *
 * @param {string} a A language code.
 * @param {string} b A language code.
 * @return {boolean} True when they match.
 */
export const isSameLanguage = ( a, b ) => {
	const normalize = ( language ) =>
		String( language ?? '' )
			.replace( /[^a-z0-9-]/gi, '' )
			.toLowerCase();
	return normalize( a ) === normalize( b );
};
