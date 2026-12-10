import DriversPage from '../../../../admin/pages/user_managment/driver/drivers';
import { useSubAdminPermissions } from '../../../../../context/subAdminPermissionsContext';

export default function SubAdminDrivers() {
    const { can } = useSubAdminPermissions();

    return (
        <DriversPage
            basePath="/team"
            canViewUsers={can('view_users')}
            canAddUsers={can('add_users')}
            canManageUsers={can('edit_profiles') || can('deactivate_users')}
        />
    );
}
