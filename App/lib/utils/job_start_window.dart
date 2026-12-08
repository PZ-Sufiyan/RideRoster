import 'session_schedule.dart';

/// Validates whether a driver is within the allowed route start window.
///
/// Morning (outbound) and evening (inbound):
/// - up to [SessionSchedule.startBeforeMinutes] before scheduled start
/// - up to [SessionSchedule.startAfterMinutes] after scheduled start
class JobStartWindow {
  JobStartWindow._();

  static const int beforeMinutes = SessionSchedule.startBeforeMinutes;
  static const int afterMinutes = SessionSchedule.startAfterMinutes;

  static String? validate({
    required String direction,
    required String? morningStartTime,
    required String? eveningStartTime,
    DateTime? now,
  }) =>
      SessionSchedule.validateStartWindow(
        direction: direction,
        morningStartTime: morningStartTime,
        eveningStartTime: eveningStartTime,
        now: now,
      );

  static String? allowedWindowLabel({
    required String direction,
    required String? morningStartTime,
    required String? eveningStartTime,
  }) =>
      SessionSchedule.startWindowLabel(
        direction: direction,
        morningStartTime: morningStartTime,
        eveningStartTime: eveningStartTime,
      );
}
