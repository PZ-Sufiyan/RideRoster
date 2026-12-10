import EditPA from '../../../../admin/pages/user_managment/PA/edit_pa';
import { useSubAdminPermissions } from '../../../../../context/subAdminPermissionsContext';

export default function SubAdminEditPA() {
    const { can } = useSubAdminPermissions();

    return (
        <EditPA
            basePath="/team"
            canEditProfiles={can('edit_profiles')}
        />
    );
}
