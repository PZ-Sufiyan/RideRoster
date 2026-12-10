import React, { createContext, useContext } from 'react';

const JobsNavContext = createContext({ basePath: '/portal' });

export function JobsNavProvider({ basePath = '/portal', children }) {
    return (
        <JobsNavContext.Provider value={{ basePath }}>
            {children}
        </JobsNavContext.Provider>
    );
}

export function useJobsNav() {
    return useContext(JobsNavContext);
}