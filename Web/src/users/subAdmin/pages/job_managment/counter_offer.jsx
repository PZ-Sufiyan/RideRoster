import CounterOfferReview from '../../../admin/pages/job_managment/counter_offer';
import { useSubAdminPermissions } from '../../../../context/subAdminPermissionsContext';

export default function SubAdminCounterOffer() {
    const { can } = useSubAdminPermissions();

    return (
        <CounterOfferReview
            basePath="/team"
            canEditJobs={can('edit_jobs')}
            canViewUsers={can('view_users')}
        />
    );
}