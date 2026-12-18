import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';

import 'app_colors.dart';
import 'size_confg.dart';

DateTime _dateOnly(DateTime value) =>
    DateTime(value.year, value.month, value.day);

DateTime _clampDate(DateTime value, DateTime first, DateTime last) {
  final d = _dateOnly(value);
  if (d.isBefore(first)) return first;
  if (d.isAfter(last)) return last;
  return d;
}

/// Screen-size-safe full date picker (day + month + year).
///
/// Uses a bottom-sheet wheel picker instead of Material [showDatePicker],
/// which on narrow / foldable layouts can appear stuck on the year grid.
Future<DateTime?> pickFullDate(
  BuildContext context, {
  required DateTime initialDate,
  required DateTime firstDate,
  required DateTime lastDate,
  String title = 'Select date',
}) async {
  final first = _dateOnly(firstDate);
  final last = _dateOnly(lastDate);
  if (last.isBefore(first)) {
    throw ArgumentError('lastDate must be on or after firstDate');
  }

  var selected = _clampDate(initialDate, first, last);

  return showModalBottomSheet<DateTime>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.white,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
    ),
    builder: (ctx) {
      SizeConfig.init(ctx);
      final media = MediaQuery.of(ctx);
      // Cap height so Duo / foldable / short screens still show wheels + actions.
      final pickerHeight = (media.size.height * 0.28).clamp(180.0, 240.0);

      return SafeArea(
        child: Padding(
          padding: EdgeInsets.only(
            left: SizeConfig.r(16),
            right: SizeConfig.r(16),
            top: SizeConfig.r(12),
            bottom: SizeConfig.r(12) + media.viewInsets.bottom,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: SizeConfig.r(40),
                height: SizeConfig.r(4),
                margin: EdgeInsets.only(bottom: SizeConfig.r(12)),
                decoration: BoxDecoration(
                  color: const Color(0xFFE0E8F3),
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
              Text(
                title,
                style: TextStyle(
                  fontSize: SizeConfig.sp(16),
                  fontWeight: FontWeight.w600,
                  color: AppColors.textDark,
                ),
              ),
              SizedBox(height: SizeConfig.r(4)),
              Text(
                'Select day, month and year',
                style: TextStyle(
                  fontSize: SizeConfig.sp(13),
                  color: AppColors.textMedium,
                ),
              ),
              SizedBox(height: SizeConfig.r(8)),
              SizedBox(
                height: pickerHeight,
                child: CupertinoTheme(
                  data: const CupertinoThemeData(
                    textTheme: CupertinoTextThemeData(
                      dateTimePickerTextStyle: TextStyle(
                        fontSize: 18,
                        color: AppColors.textDark,
                      ),
                    ),
                  ),
                  child: CupertinoDatePicker(
                    mode: CupertinoDatePickerMode.date,
                    initialDateTime: selected,
                    minimumDate: first,
                    maximumDate: last,
                    onDateTimeChanged: (value) {
                      selected = _clampDate(value, first, last);
                    },
                  ),
                ),
              ),
              SizedBox(height: SizeConfig.r(8)),
              Row(
                children: [
                  Expanded(
                    child: TextButton(
                      onPressed: () => Navigator.pop(ctx),
                      child: Text(
                        'Cancel',
                        style: TextStyle(
                          fontSize: SizeConfig.sp(15),
                          color: AppColors.textMedium,
                        ),
                      ),
                    ),
                  ),
                  Expanded(
                    child: ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.primary,
                        foregroundColor: Colors.white,
                        elevation: 0,
                        padding: EdgeInsets.symmetric(
                          vertical: SizeConfig.r(12),
                        ),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(
                            SizeConfig.radius,
                          ),
                        ),
                      ),
                      onPressed: () => Navigator.pop(ctx, selected),
                      child: Text(
                        'Done',
                        style: TextStyle(
                          fontSize: SizeConfig.sp(15),
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      );
    },
  );
}
