import SOSPage from '../../../admin/pages/sos/sos'
import { useSubAdminPermissions } from '../../../../context/subAdminPermissionsContext'

export default function SubAdmin_SOSPage() {
    const { can } = useSubAdminPermissions()

    return (
        <SOSPage
            basePath="/team"
            canViewSos={can('view_jobs') || can('view_users')}
        />
    )
}