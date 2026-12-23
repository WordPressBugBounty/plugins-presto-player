const { Modal, Button } = wp.components;
const { dispatch, useSelect } = wp.data;
import { __ } from '@wordpress/i18n';
import ProBadge from '@/admin/blocks/shared/components/ProBadge';
import useUpgradeCTA from '@/admin/dashboard/hooks/useUpgradeCTA';
import { PRO_STATES, getProLinks } from '@/admin/dashboard/hooks/proState';

export default function () {
	const closeModal = () => {
		dispatch( 'presto-player/player' ).setProModal( false );
	};

	const open = useSelect( ( select ) => {
		return select( 'presto-player/player' ).proModal();
	} );

	// Block editor is outside the dashboard SPA — no router history available.
	// The links navigate on their own: same tab for in-app actions, new tab
	// for pricing and renewal.
	const cta = useUpgradeCTA();
	const { state, target, rel } = cta;
	let { message: body, label, href, showButton } = cta;
	const needsUpdate = state === PRO_STATES.ACTIVE;

	if ( needsUpdate ) {
		// Licensed, but blocks also open this for features that need a newer Pro.
		href = getProLinks( window?.prestoPlayer || {} ).plugins;
		body = href
			? __(
					'This feature needs a newer version of Presto Player Pro. Update it from the Plugins page.',
					'presto-player'
			  )
			: __(
					'This feature needs a newer version of Presto Player Pro. Ask a site admin to update it.',
					'presto-player'
			  );
		label = __( 'Go to Plugins', 'presto-player' );
		showButton = !! href;
	} else if ( state === PRO_STATES.NOT_INSTALLED ) {
		body = __(
			'Get this feature and more with the Pro version of Presto Player!',
			'presto-player'
		);
	} else if ( state === PRO_STATES.NO_KEY ) {
		body = __(
			'Activate your Pro license to unlock this feature.',
			'presto-player'
		);
	}

	return open ? (
		<Modal
			title={ __( 'Pro Feature', 'presto-player' ) }
			onRequestClose={ closeModal }
		>
			<h2>
				{ needsUpdate ? (
					__( 'Update Presto Player Pro', 'presto-player' )
				) : (
					<>
						{ __( 'Unlock Presto Player', 'presto-player' ) } <ProBadge />
					</>
				) }
			</h2>
			<p>{ body }</p>
			{ showButton && (
				<Button href={ href } target={ target } rel={ rel } isPrimary>
					{ label }
				</Button>
			) }
		</Modal>
	) : (
		''
	);
}
