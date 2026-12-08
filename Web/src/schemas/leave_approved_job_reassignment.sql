-- Allow job reassignment alerts when leave approval removes a driver from a job.
-- Run in Supabase SQL Editor (safe to re-run).

alter table public.job_reassignment_alerts
  drop constraint if exists job_reassignment_alerts_reason_check;

alter table public.job_reassignment_alerts
  add constraint job_reassignment_alerts_reason_check check (
    reason in (
      'company_vehicle_document_expiry',
      'company_driver_document_expiry',
      'private_vehicle_document_expiry',
      'private_driver_document_expiry',
      'driver_account_deleted',
      'leave_approved'
    )
  );
