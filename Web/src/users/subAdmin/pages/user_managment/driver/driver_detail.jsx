import DriverDetail from '../../../../admin/pages/user_managment/driver/driver_detail';
import { useSubAdminPermissions } from '../../../../../context/subAdminPermissionsContext';

export default function SubAdminDriverDetail() {
    const { can } = useSubAdminPermissions();

    return (
        <DriverDetail
            basePath="/team"
            canViewUsers={can('view_users')}
        />
    );
}
