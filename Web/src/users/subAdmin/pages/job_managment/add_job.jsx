import AddJob from '../../../admin/pages/job_managment/add_job';
import { useSubAdminPermissions } from '../../../../context/subAdminPermissionsContext';

export default function SubAdminAddJob() {
    const { can } = useSubAdminPermissions();

    return (
        <AddJob
            basePath="/team"
            canCreateJobs={can('create_jobs')}
        />
    );
}