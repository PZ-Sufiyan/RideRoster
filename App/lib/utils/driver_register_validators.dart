import 'package:flutter/services.dart';
import 'package:phone_numbers_parser/phone_numbers_parser.dart';

import '../model/driver_register_data.dart';
import '../model/passenger_assistant_register_data.dart';

/// Shared validation helpers for driver / PA self-registration.
class DriverRegisterValidators {
  DriverRegisterValidators._();

  static const int personNameMaxLength = 50;
  static const int passportNumberMaxLength = 30;
  static const int emailMaxLength = 254;
  static const int passwordMinLength = 8;
  static const int passwordMaxLength = 15;

  static final RegExp _personName = RegExp(r'^[A-Za-z0-9]+(?: [A-Za-z0-9]+)*$');
  static final RegExp _email = RegExp(
    r'^[A-Za-z0-9]+(?:[._%+\-][A-Za-z0-9]+)*@[A-Za-z0-9]+(?:[.\-][A-Za-z0-9]+)*\.[A-Za-z]{2,}$',
  );
  static final RegExp _emergencyName = RegExp(r'^[A-Za-z0-9]+(?: [A-Za-z0-9]+)*$');
  static final RegExp _hasLower = RegExp(r'[a-z]');
  static final RegExp _hasUpper = RegExp(r'[A-Z]');
  static final RegExp _hasDigit = RegExp(r'[0-9]');
  static final RegExp _hasSpecial = RegExp(r'[^A-Za-z0-9]');

  static final TextInputFormatter lettersOnlyFormatter =
      FilteringTextInputFormatter.allow(RegExp(r'[A-Za-z0-9 ]'));

  static final List<TextInputFormatter> personNameFormatters = [
    PersonNameTextFormatter(maxLength: personNameMaxLength),
  ];

  static final TextInputFormatter lettersAndSpacesFormatter =
      FilteringTextInputFormatter.allow(RegExp(r'[A-Za-z0-9 ]'));

  static final List<TextInputFormatter> emergencyNameFormatters = [
    EmergencyNameTextFormatter(maxLength: personNameMaxLength),
  ];

  static final List<TextInputFormatter> emailFormatters = [
    FilteringTextInputFormatter.deny(RegExp(r'\s')),
    LengthLimitingTextInputFormatter(emailMaxLength),
    LowerCaseTextFormatter(),
  ];

  static final List<TextInputFormatter> passportNumberFormatters = [
    LengthLimitingTextInputFormatter(passportNumberMaxLength),
  ];

  static String? personName(String? value, {required String label}) {
    final raw = value ?? '';
    if (raw.contains(RegExp(r' {2,}'))) {
      return 'Use only a single space between words.';
    }
    final v = raw.trim().replaceAll(RegExp(r' +'), ' ');
    if (v.isEmpty) return '$label is required.';
    if (v.length > personNameMaxLength) {
      return '$label must be at most $personNameMaxLength characters.';
    }
    if (!_personName.hasMatch(v)) {
      return '$label may only contain letters, numbers, and single spaces.';
    }
    return null;
  }

  static String? emailAddress(String? value) {
    final raw = value ?? '';
    if (raw.contains(RegExp(r'\s'))) {
      return 'Email address cannot contain spaces.';
    }
    final v = raw.trim().toLowerCase();
    if (v.isEmpty) return 'Email address is required.';
    if (v.length > emailMaxLength) {
      return 'Email address is too long.';
    }
    if (v.split('@').length != 2) {
      return 'Please enter a valid email address.';
    }
    final local = v.split('@').first;
    if (local.isEmpty || local.length > 64) {
      return 'Please enter a valid email address.';
    }
    if (local.startsWith('.') || local.endsWith('.') || local.contains('..')) {
      return 'Please enter a valid email address.';
    }
    if (v.contains('..')) {
      return 'Please enter a valid email address.';
    }
    if (!_email.hasMatch(v)) return 'Please enter a valid email address.';
    return null;
  }

  static String? mobileNumberValue(
    String? international, {
    bool required = true,
    String label = 'Mobile number',
  }) {
    final v = (international ?? '').trim();
    if (v.isEmpty) {
      return required ? '$label is required.' : null;
    }
    try {
      final parsed = PhoneNumber.parse(v);
      if (parsed.nsn.isEmpty) {
        return required ? '$label is required.' : null;
      }
      if (!parsed.isValid(type: PhoneNumberType.mobile)) {
        return 'Enter a valid mobile number for the selected country.';
      }
    } catch (_) {
      return 'Enter a valid mobile number for the selected country.';
    }
    return null;
  }

  static const String passwordRulesHint =
      'Password must be 8–15 characters and include at least one uppercase letter, one lowercase letter, one number, and one symbol.';

  static String? passwordValue(String? value) {
    final v = value ?? '';
    if (v.isEmpty) return 'Password is required.';
    if (v.length < passwordMinLength || v.length > passwordMaxLength) {
      return 'Password must be between $passwordMinLength and $passwordMaxLength characters.';
    }
    if (!_hasLower.hasMatch(v)) {
      return 'Password must include at least one lowercase letter.';
    }
    if (!_hasUpper.hasMatch(v)) {
      return 'Password must include at least one uppercase letter.';
    }
    if (!_hasDigit.hasMatch(v)) {
      return 'Password must include at least one number.';
    }
    if (!_hasSpecial.hasMatch(v)) {
      return 'Password must include at least one symbol.';
    }
    return null;
  }

  static String? confirmPasswordValue(String? password, String? confirm) {
    if ((confirm ?? '').isEmpty) return 'Please confirm your password.';
    if (password != confirm) return 'Password and confirm password must match.';
    return null;
  }

  static String? emergencyNameValue(String? value, {bool required = true}) {
    final raw = value ?? '';
    if (raw.contains(RegExp(r' {2,}'))) {
      return 'Use only a single space between words.';
    }
    final v = raw.trim().replaceAll(RegExp(r' +'), ' ');
    if (v.isEmpty) {
      return required ? 'Emergency contact name is required.' : null;
    }
    if (v.length > personNameMaxLength) {
      return 'Emergency contact name must be at most $personNameMaxLength characters.';
    }
    if (!_emergencyName.hasMatch(v)) {
      return 'Emergency contact name may only contain letters, numbers, and single spaces.';
    }
    return null;
  }

  static String? passportNumberValue(String? value) {
    final v = (value ?? '').trim();
    if (v.isEmpty) return null;
    if (v.length > passportNumberMaxLength) {
      return 'Passport number must be at most $passportNumberMaxLength characters.';
    }
    return null;
  }

  static String? requiredText(String? value, {required String label}) {
    if ((value ?? '').trim().isEmpty) return '$label is required.';
    return null;
  }

  static String? _expiryIfUploaded({
    required bool hasFile,
    required DateTime? expiry,
    required String label,
  }) {
    if (hasFile && expiry == null) {
      return '$label expiry date is required when the document is uploaded.';
    }
    return null;
  }

  static Step1ValidationResult validateStep1({
    required String firstName,
    required String lastName,
    required String email,
    required String mobileNumber,
    required String password,
    required String confirmPassword,
    required String companyName,
    required String companyId,
    required String residentialAddress,
    required String emergencyContactName,
    required String emergencyContactPhone,
    required String nationality,
    String? passportNumber,
  }) {
    final errors = <String, String>{};
    void put(String key, String? err) {
      if (err != null) errors[key] = err;
    }

    put('firstName', personName(firstName, label: 'First name'));
    put('lastName', personName(lastName, label: 'Last name'));
    put('email', emailAddress(email));
    put('mobile', mobileNumberValue(mobileNumber));
    put('password', passwordValue(password));
    put('confirmPassword', confirmPasswordValue(password, confirmPassword));
    put('company', requiredText(companyName, label: 'Company name'));
    if (companyName.trim().isNotEmpty && companyId.trim().isEmpty) {
      errors['company'] = 'Please select a company from the list.';
    }
    put(
      'emergencyContactName',
      emergencyNameValue(emergencyContactName, required: false),
    );
    put(
      'emergencyContactPhone',
      mobileNumberValue(
        emergencyContactPhone,
        required: false,
        label: 'Emergency contact phone',
      ),
    );
    put('nationality', requiredText(nationality, label: 'Nationality'));
    put('passportNumber', passportNumberValue(passportNumber));
    return Step1ValidationResult(errors: errors);
  }

  /// PA step 1 — personal details (emergency is the last step).
  static Step1ValidationResult validatePaStep1({
    required String firstName,
    required String lastName,
    required String email,
    required String mobileNumber,
    required String password,
    required String confirmPassword,
    required String companyName,
    required String companyId,
    required String residentialAddress,
    required String nationality,
    required bool isBritishPassportHolder,
    required String rightToWorkCode,
    String? passportNumber,
  }) {
    final errors = <String, String>{};
    void put(String key, String? err) {
      if (err != null) errors[key] = err;
    }

    put('firstName', personName(firstName, label: 'First name'));
    put('lastName', personName(lastName, label: 'Last name'));
    put('email', emailAddress(email));
    put('mobile', mobileNumberValue(mobileNumber));
    put('password', passwordValue(password));
    put('confirmPassword', confirmPasswordValue(password, confirmPassword));
    put('company', requiredText(companyName, label: 'Company'));
    if (companyName.trim().isNotEmpty && companyId.trim().isEmpty) {
      errors['company'] = 'Please select a company from the list.';
    }
    put('nationality', requiredText(nationality, label: 'Nationality'));
    put('passportNumber', passportNumberValue(passportNumber));
    // Right to work is optional for non-British; hidden for British.
    return Step1ValidationResult(errors: errors);
  }

  static Step2ValidationResult validateStep2({
    required String registrationNumber,
    required String taxiPlateNumber,
    required String? make,
    required String model,
    required String vehicleColour,
    required DateTime? yearOfFirstRegistration,
    required String? licensingType,
    required String? category,
    required String? variant,
  }) {
    final errors = <String, String>{};
    void put(String key, String? err) {
      if (err != null) errors[key] = err;
    }

    put(
      'registrationNumber',
      requiredText(registrationNumber, label: 'Registration number'),
    );
    if (yearOfFirstRegistration == null) {
      errors['year'] = 'Year of first registration is required.';
    }
    if (category == null || category.isEmpty) {
      errors['vehicleType'] = 'Please select a vehicle type.';
    } else if (variant == null || variant.isEmpty) {
      errors['vehicleType'] = 'Please select a vehicle type option.';
    }
    return Step2ValidationResult(errors: errors);
  }

  static String? validateStep3Documents(DriverRegisterData d) {
    if (d.licenseNumber.trim().isEmpty) {
      return 'License number is required.';
    }

    final hasDrivingLicense =
        d.drivingLicenseFront != null || d.drivingLicenseBack != null;
    final drivingExpiryError = _expiryIfUploaded(
      hasFile: hasDrivingLicense,
      expiry: d.drivingLicenseExpiry,
      label: 'Driving license',
    );
    if (drivingExpiryError != null) return drivingExpiryError;

    final hasTaxiBadge = d.taxiBadgeFront != null || d.taxiBadgeBack != null;
    final taxiBadgeExpiryError = _expiryIfUploaded(
      hasFile: hasTaxiBadge,
      expiry: d.taxiBadgeExpiry,
      label: 'Taxi badge',
    );
    if (taxiBadgeExpiryError != null) return taxiBadgeExpiryError;

    final hasDbs = d.dbsCertFront != null || d.dbsCertBack != null;
    final dbsExpiryError = _expiryIfUploaded(
      hasFile: hasDbs,
      expiry: d.dbsCertExpiry,
      label: 'DBS certificate',
    );
    if (dbsExpiryError != null) return dbsExpiryError;

    final passportExpiryError = _expiryIfUploaded(
      hasFile: d.passportFile != null,
      expiry: d.passportExpiry,
      label: 'Passport',
    );
    if (passportExpiryError != null) return passportExpiryError;

    final motExpiryError = _expiryIfUploaded(
      hasFile: d.motCertificate != null,
      expiry: d.motCertificateExpiry,
      label: 'MOT certificate',
    );
    if (motExpiryError != null) return motExpiryError;

    final taxiPlateExpiryError = _expiryIfUploaded(
      hasFile: d.taxiLicensePlate != null,
      expiry: d.taxiLicensePlateExpiry,
      label: 'Taxi license plate',
    );
    if (taxiPlateExpiryError != null) return taxiPlateExpiryError;

    final insuranceExpiryError = _expiryIfUploaded(
      hasFile: d.insuranceCertificate != null,
      expiry: d.insuranceCertificateExpiry,
      label: 'Insurance certificate',
    );
    if (insuranceExpiryError != null) return insuranceExpiryError;

    return null;
  }

  /// PA documents — all optional; expiry required only when that doc is uploaded.
  static String? validatePaStep3Documents(PassengerAssistantRegisterData d) {
    final passportExpiryError = _expiryIfUploaded(
      hasFile: d.passportCopy != null,
      expiry: d.passportExpiry,
      label: 'Passport',
    );
    if (passportExpiryError != null) return passportExpiryError;

    final safeguardingExpiryError = _expiryIfUploaded(
      hasFile: d.safeguardingCertificate != null,
      expiry: d.safeguardingExpiry,
      label: 'Safeguarding certificate',
    );
    if (safeguardingExpiryError != null) return safeguardingExpiryError;

    return null;
  }

  /// PA final step — emergency contact (optional; validate format if filled).
  static Step1ValidationResult validatePaStep4Emergency({
    required String emergencyContactName,
    required String emergencyContactPhone,
  }) {
    final errors = <String, String>{};
    final nameErr = emergencyNameValue(emergencyContactName, required: false);
    if (nameErr != null) errors['emergencyContactName'] = nameErr;
    final phoneErr = mobileNumberValue(
      emergencyContactPhone,
      required: false,
      label: 'Emergency contact phone',
    );
    if (phoneErr != null) errors['emergencyContactPhone'] = phoneErr;
    return Step1ValidationResult(errors: errors);
  }
}

class Step1ValidationResult {
  Step1ValidationResult({required this.errors});
  final Map<String, String> errors;
  bool get isValid => errors.isEmpty;
  String? get firstError => errors.isEmpty ? null : errors.values.first;
}

class Step2ValidationResult {
  Step2ValidationResult({required this.errors});
  final Map<String, String> errors;
  bool get isValid => errors.isEmpty;
  String? get firstError => errors.isEmpty ? null : errors.values.first;
}

/// Letters, numbers, and single spaces. Capitalizes the first letter of each word.
class PersonNameTextFormatter extends TextInputFormatter {
  PersonNameTextFormatter({this.maxLength = 50});

  final int maxLength;

  @override
  TextEditingValue formatEditUpdate(
    TextEditingValue oldValue,
    TextEditingValue newValue,
  ) {
    var text = newValue.text.replaceAll(RegExp(r'[^A-Za-z0-9 ]'), '');
    text = text.replaceFirst(RegExp(r'^ +'), '');
    text = text.replaceAll(RegExp(r' {2,}'), ' ');
    if (text.length > maxLength) {
      text = text.substring(0, maxLength);
    }
    if (text.isEmpty) {
      return const TextEditingValue(
        text: '',
        selection: TextSelection.collapsed(offset: 0),
      );
    }
    final formatted = text
        .split(' ')
        .map((word) {
          if (word.isEmpty) return word;
          return '${word[0].toUpperCase()}${word.substring(1).toLowerCase()}';
        })
        .join(' ');
    return TextEditingValue(
      text: formatted,
      selection: TextSelection.collapsed(offset: formatted.length),
    );
  }
}

/// Letters, numbers, and single spaces. Capitalizes the first letter of each word.
class EmergencyNameTextFormatter extends TextInputFormatter {
  EmergencyNameTextFormatter({this.maxLength = 50});

  final int maxLength;

  @override
  TextEditingValue formatEditUpdate(
    TextEditingValue oldValue,
    TextEditingValue newValue,
  ) {
    var text = newValue.text.replaceAll(RegExp(r'[^A-Za-z0-9 ]'), '');
    text = text.replaceFirst(RegExp(r'^ +'), '');
    text = text.replaceAll(RegExp(r' {2,}'), ' ');
    if (text.length > maxLength) {
      text = text.substring(0, maxLength);
    }
    final formatted = text
        .split(' ')
        .map((word) {
          if (word.isEmpty) return word;
          return '${word[0].toUpperCase()}${word.substring(1).toLowerCase()}';
        })
        .join(' ');
    return TextEditingValue(
      text: formatted,
      selection: TextSelection.collapsed(offset: formatted.length),
    );
  }
}

class LowerCaseTextFormatter extends TextInputFormatter {
  @override
  TextEditingValue formatEditUpdate(
    TextEditingValue oldValue,
    TextEditingValue newValue,
  ) {
    return newValue.copyWith(text: newValue.text.toLowerCase());
  }
}
