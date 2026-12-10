import JobCalendar from '../../../admin/pages/job_managment/job_calender';
import { useSubAdminPermissions } from '../../../../context/subAdminPermissionsContext';

export default function SubAdminJobCalendar() {
    const { can } = useSubAdminPermissions();

    return (
        <JobCalendar
            basePath="/team"
            canCreateJobs={can('create_jobs')}
        />
    );
}