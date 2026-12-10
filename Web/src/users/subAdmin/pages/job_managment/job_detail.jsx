import JobDetail from '../../../admin/pages/job_managment/job_detail';
import { useSubAdminPermissions } from '../../../../context/subAdminPermissionsContext';

export default function SubAdminJobDetail() {
    const { can } = useSubAdminPermissions();

    return (
        <JobDetail
            basePath="/team"
            canViewJobs={can('view_jobs')}
            canEditJobs={can('edit_jobs')}
            canCancelJobs={can('cancel_jobs')}
        />
    );
}