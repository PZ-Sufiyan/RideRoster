import PassengersPage from '../../../../admin/pages/user_managment/passenger/passengers';
import { useSubAdminPermissions } from '../../../../../context/subAdminPermissionsContext';

export default function SubAdminPassengers() {
    const { can } = useSubAdminPermissions();

    return (
        <PassengersPage
            basePath="/team"
            canViewUsers={can('view_users')}
            canAddUsers={can('add_users')}
            canManageUsers={can('edit_profiles') || can('deactivate_users')}
        />
    );
}
