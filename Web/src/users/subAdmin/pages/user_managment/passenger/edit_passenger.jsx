import EditPassenger from '../../../../admin/pages/user_managment/passenger/edit_passenger';
import { useSubAdminPermissions } from '../../../../../context/subAdminPermissionsContext';

export default function SubAdminEditPassenger() {
    const { can } = useSubAdminPermissions();

    return (
        <EditPassenger
            basePath="/team"
            canEditProfiles={can('edit_profiles')}
        />
    );
}
