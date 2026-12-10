import SOSDetail from '../../../admin/pages/sos/sos_detail'
import { useSubAdminPermissions } from '../../../../context/subAdminPermissionsContext'

export default function SubAdmin_SOSDetail() {
    const { can } = useSubAdminPermissions()

    return (
        <SOSDetail
            basePath="/team"
            canViewSos={can('view_jobs') || can('view_users')}
            canResolveSos={can('edit_jobs')}
            canViewJobs={can('view_jobs')}
        />
    )
}