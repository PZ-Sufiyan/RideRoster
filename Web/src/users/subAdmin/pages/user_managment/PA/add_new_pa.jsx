import AddNewPA from '../../../../admin/pages/user_managment/PA/add_new_pa';
import { useSubAdminPermissions } from '../../../../../context/subAdminPermissionsContext';

export default function SubAdminAddPA() {
    const { can } = useSubAdminPermissions();

    return (
        <AddNewPA
            basePath="/team"
            canAddUsers={can('add_users')}
        />
    );
}
