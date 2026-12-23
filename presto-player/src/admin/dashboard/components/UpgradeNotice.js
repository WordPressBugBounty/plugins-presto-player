import { useState } from 'react';
import { Button, Container } from '@bsf/force-ui';
import { X as XIcon } from 'lucide-react';
import { useHistory } from '../router/router';
import useUpgradeCTA from '../hooks/useUpgradeCTA';
import { PRO_STATES } from '../hooks/proState';

import { __ } from '@wordpress/i18n';

const COOKIE_NAME = 'presto_player_upgrade_notice_seen';
const COOKIE_DAYS = 10;

const getCookie = ( name ) => {
	const match = document.cookie.match(
		new RegExp(
			'(?:^|; )' + name.replace( /([.$?*|{}()[\]\\/+^])/g, '\\$1' ) + '=([^;]*)'
		)
	);
	if ( ! match ) {
		return null;
	}
	try {
		return decodeURIComponent( match[ 1 ] );
	} catch {
		return null;
	}
};

const setCookie = ( name, value, days ) => {
	const expires = new Date();
	expires.setTime( expires.getTime() + days * 24 * 60 * 60 * 1000 );
	const secure = window.location.protocol === 'https:' ? '; Secure' : '';
	document.cookie = `${ name }=${ encodeURIComponent(
		value
	) }; expires=${ expires.toUTCString() }; path=/; SameSite=Lax${ secure }`;
};

const UpgradeNotice = () => {
	const [ showNotice, setShowNotice ] = useState(
		() => ! getCookie( COOKIE_NAME )
	);
	const history = useHistory();
	const {
		state,
		message,
		label,
		onClick,
		showButton,
		isPremium,
		showLicenseLink,
		licenseLinkLabel,
		openLicense,
	} = useUpgradeCTA( history );

	if ( isPremium ) {
		return null;
	}

	if ( ! showNotice ) {
		return null;
	}

	const handleClose = () => {
		setShowNotice( false );
		setCookie( COOKIE_NAME, 'true', COOKIE_DAYS );
	};

	return (
		<Container
			className="relative bg-brand-background-hover-100 p-2 text-xs text-center gap-1"
			align="center"
		>
			<p className="text-text-primary w-full lg:mx-0 m-0 p-0">
				<span className="font-semibold text-xs">{ message }</span>{ ' ' }
				{ showButton && (
					<Button
						variant="link"
						className="p-0 [&>span]:p-0 underline underline-offset-2 font-normal"
						size="xs"
						onClick={ onClick }
					>
						{ label }
					</Button>
				) }
				{ showLicenseLink && (
					<>
						{ ' ' + __( 'or', 'presto-player' ) + ' ' }
						<Button
							variant="link"
							className="p-0 [&>span]:p-0 underline underline-offset-2 font-normal"
							size="xs"
							onClick={ openLicense }
						>
							{ licenseLinkLabel }
						</Button>
					</>
				) }
				{ state === PRO_STATES.NOT_INSTALLED && (
					<span className="font-normal text-xs">
						{ ' ' +
							__( 'and unlock the full power of', 'presto-player' ) +
							' Presto Player!' }
					</span>
				) }
			</p>
			<Container.Item className="absolute right-2 inset-y-0 inline-flex items-center">
				<Button
					variant="ghost"
					size="xs"
					className="p-1 hover:bg-transparent"
					icon={ <XIcon className="size-4" /> }
					onClick={ handleClose }
					aria-label={ __( 'Dismiss upgrade notice', 'presto-player' ) }
				/>
			</Container.Item>
		</Container>
	);
};

export default UpgradeNotice;
