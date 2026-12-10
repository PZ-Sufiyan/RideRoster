import JobCalendarView from '../../../../components/JobCalendarView';

const JobCalendar = ({ basePath = '/portal', canCreateJobs = true }) => (
    <JobCalendarView
        createJobPath={`${basePath}/jobs/add-job`}
        showCreateJob={canCreateJobs}
    />
);

export default JobCalendar;