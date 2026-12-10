import PassengerDetail from '../../../../admin/pages/user_managment/passenger/passenger_detail';
import { useSubAdminPermissions } from '../../../../../context/subAdminPermissionsContext';

export default function SubAdminPassengerDetail() {
    const { can } = useSubAdminPermissions();

    return (
        <PassengerDetail
            basePath="/team"
            canViewUsers={can('view_users')}
        />
    );
}
