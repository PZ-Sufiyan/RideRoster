import PAListPage from '../../../../admin/pages/user_managment/PA/pa_list';
import { useSubAdminPermissions } from '../../../../../context/subAdminPermissionsContext';

export default function SubAdminPAList() {
    const { can } = useSubAdminPermissions();

    return (
        <PAListPage
            basePath="/team"
            canViewUsers={can('view_users')}
            canAddUsers={can('add_users')}
            canManageUsers={can('edit_profiles') || can('deactivate_users')}
        />
    );
}
