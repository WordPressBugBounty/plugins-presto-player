import { useState } from 'react';
import {
	Button,
	Text,
	Title,
	Container,
	Input,
	Checkbox,
	toast,
} from '@bsf/force-ui';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import wpApiFetch from '@wordpress/api-fetch';

import { __ } from '@wordpress/i18n';

const UserInfo = ( {
	goToNextStep,
	goToPreviousStep,
	userInfoData = {},
	setUserInfoData,
} ) => {
	const formData = userInfoData;
	const [ isSaving, setIsSaving ] = useState( false );

	const updateField = ( field, value ) => {
		setUserInfoData( ( prev ) => ( { ...prev, [ field ]: value } ) );
	};

	const handleSubmit = async ( skip = false ) => {
		const optIn = ! skip && formData.optIn;
		const { firstName, lastName, email } = formData;
		setIsSaving( true );

		try {
			await wpApiFetch( {
				path: '/presto-player/v1/onboarding/save-user-info',
				method: 'POST',
				data: {
					...( optIn && { firstName, lastName, email } ),
					subscribe: optIn,
					usageOptIn: optIn,
				},
			} );
		} catch ( error ) {
			if ( ! skip ) {
				toast.error( __( 'Error!', 'presto-player' ), {
					description:
						error?.message ||
						__(
							'Failed to save your information. Please try again.',
							'presto-player'
						),
				} );
				return;
			}
		} finally {
			setIsSaving( false );
		}

		goToNextStep();
	};

	return (
		<div>
			<Container direction="column" gap="lg" className="gap-6">
				{ /* Header */ }
				<Title
					size="lg"
					tag="h2"
					title={ __( 'Tell us about yourself', 'presto-player' ) }
				/>

				{ /* Form Fields */ }
				<div className="grid grid-cols-2 gap-6">
					{ /* First Name */ }
					<div>
						<Input
							size="md"
							label={ __( 'First Name', 'presto-player' ) }
							placeholder={ __( 'First Name', 'presto-player' ) }
							value={ formData.firstName }
							onChange={ ( value ) => updateField( 'firstName', value ) }
						/>
					</div>

					{ /* Last Name */ }
					<div>
						<Input
							size="md"
							label={ __( 'Last Name', 'presto-player' ) }
							placeholder={ __( 'Last Name', 'presto-player' ) }
							value={ formData.lastName }
							onChange={ ( value ) => updateField( 'lastName', value ) }
						/>
					</div>

					{ /* Email - full width */ }
					<div className="col-span-2">
						<Input
							size="md"
							type="email"
							label={ __( 'Email', 'presto-player' ) }
							placeholder={ __( 'Email', 'presto-player' ) }
							value={ formData.email }
							onChange={ ( value ) => updateField( 'email', value ) }
						/>
					</div>

					{ /* Communication Preferences */ }
					<div className="col-span-2 flex items-start gap-2">
						<Checkbox
							size="sm"
							id="presto-onboarding-opt-in"
							checked={ formData.optIn }
							onChange={ ( checked ) => updateField( 'optIn', checked ) }
						/>
						<Text size={ 14 } weight={ 400 } color="secondary">
							<label
								htmlFor="presto-onboarding-opt-in"
								className="cursor-pointer"
							>
								{ __(
									'Get Presto Player updates by email and share plugin usage data',
									'presto-player'
								) }
							</label>{ ' ' }
							<a
								href="https://prestoplayer.com/privacy-policy/"
								target="_blank"
								rel="noopener noreferrer"
								className="text-text-secondary underline"
							>
								{ __( 'Privacy Policy', 'presto-player' ) }
							</a>
						</Text>
					</div>
				</div>

				{ /* Divider */ }
				<hr className="border-t border-solid border-border-subtle border-b-0 m-0 w-full" />

				{ /* Footer Buttons */ }
				<Container direction="row" align="center" className="justify-between">
					<Button
						icon={ <ChevronLeft /> }
						variant="outline"
						onClick={ goToPreviousStep }
						disabled={ isSaving }
					>
						{ __( 'Back', 'presto-player' ) }
					</Button>
					<Container direction="row" align="center" gap="sm">
						<Button
							className="text-text-tertiary"
							variant="ghost"
							onClick={ () => handleSubmit( true ) }
							disabled={ isSaving }
						>
							{ __( 'Skip', 'presto-player' ) }
						</Button>
						<Button
							iconPosition="right"
							icon={ <ChevronRight /> }
							onClick={ () => handleSubmit() }
							disabled={ isSaving }
						>
							{ isSaving
								? __( 'Saving...', 'presto-player' )
								: __( 'Continue', 'presto-player' ) }
						</Button>
					</Container>
				</Container>
			</Container>
		</div>
	);
};

export default UserInfo;
