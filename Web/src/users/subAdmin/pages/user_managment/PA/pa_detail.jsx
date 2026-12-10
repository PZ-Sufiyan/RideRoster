import PADetail from '../../../../admin/pages/user_managment/PA/pa_detail';
import { useSubAdminPermissions } from '../../../../../context/subAdminPermissionsContext';

export default function SubAdminPADetail() {
    const { can } = useSubAdminPermissions();

    return (
        <PADetail
            basePath="/team"
            canViewUsers={can('view_users')}
        />
    );
}
