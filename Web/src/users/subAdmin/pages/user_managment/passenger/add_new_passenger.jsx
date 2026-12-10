import AddNewPassenger from '../../../../admin/pages/user_managment/passenger/add_new_passenger';
import { useSubAdminPermissions } from '../../../../../context/subAdminPermissionsContext';

export default function SubAdminAddPassenger() {
    const { can } = useSubAdminPermissions();

    return (
        <AddNewPassenger
            basePath="/team"
            canAddUsers={can('add_users')}
        />
    );
}
