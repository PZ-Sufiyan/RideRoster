import EditJob from '../../../admin/pages/job_managment/edit_job';
import { useSubAdminPermissions } from '../../../../context/subAdminPermissionsContext';

export default function SubAdminEditJob() {
    const { can } = useSubAdminPermissions();

    return (
        <EditJob
            basePath="/team"
            canEditJobs={can('edit_jobs')}
        />
    );
}