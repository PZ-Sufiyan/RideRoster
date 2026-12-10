import JobsList from '../../../admin/pages/job_managment/jobs_list';
import { useSubAdminPermissions } from '../../../../context/subAdminPermissionsContext';

export default function SubAdminJobsList() {
    const { can } = useSubAdminPermissions();

    return (
        <JobsList
            basePath="/team"
            canViewJobs={can('view_jobs')}
            canCreateJobs={can('create_jobs')}
            canEditJobs={can('edit_jobs')}
        />
    );
}