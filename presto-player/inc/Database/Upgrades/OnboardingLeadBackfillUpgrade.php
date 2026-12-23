<?php
/**
 * One-time send of onboarding leads stored by 4.2.0–4.5.4.
 *
 * @package PrestoPlayer
 * @subpackage Database\Upgrades
 */

namespace PrestoPlayer\Database\Upgrades;

use PrestoPlayer\Services\Onboarding;

/**
 * From 4.2.0 to 4.5.4, onboarding posted opted-in leads to a metrics server
 * route that never existed, so none of them arrived. Those sites still hold
 * the lead in the user info option, with an `opt_in` key that 4.5.5+ never
 * writes. This schedules one WP-Cron send for an opted-in row and deletes an
 * opted-out row, which is PII the site no longer needs.
 *
 * Runs at plugin load on any request, before pluggable.php, so it only reads
 * and writes options and schedules. Onboarding::backfill_lead() does the user
 * lookup and the HTTP call from cron.
 */
class OnboardingLeadBackfillUpgrade {

	/**
	 * Marker option that flips to 'yes' the first time run() executes,
	 * whether or not a send was scheduled.
	 *
	 * @var string
	 */
	private $done_option = 'presto_player_onboarding_lead_backfill_done';

	/**
	 * Execute the backfill check exactly once.
	 *
	 * @return void
	 */
	public function run() {
		if ( 'yes' === get_option( $this->done_option, 'no' ) ) {
			return;
		}

		// Set the done flag first so we never re-run, regardless of the branch below.
		update_option( $this->done_option, 'yes' );

		$user_info = get_option( Onboarding::USER_INFO_OPTION );

		// No stored lead, or the 4.5.5+ shape (no opt_in key): nothing to send.
		if ( ! is_array( $user_info ) || ! array_key_exists( 'opt_in', $user_info ) ) {
			return;
		}

		// The box was unticked, so the lead was never meant to leave the site.
		if ( false === $user_info['opt_in'] ) {
			delete_option( Onboarding::USER_INFO_OPTION );
			return;
		}

		if ( true === $user_info['opt_in'] && empty( $user_info['synced'] ) ) {
			wp_schedule_single_event( time(), Onboarding::BACKFILL_HOOK );
		}
	}
}
