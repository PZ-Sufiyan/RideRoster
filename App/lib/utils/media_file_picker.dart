import 'dart:io';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:path/path.dart' as p;

import 'app_colors.dart';
import 'size_confg.dart';

/// What the Files option may return.
enum UploadPickKind {
  /// Camera / gallery / files — images and PDFs.
  documentOrImage,

  /// Camera / gallery / files — images only (e.g. profile photo).
  imageOnly,
}

/// Shared Take photo · Gallery · Files sheet for signup and profile uploads.
Future<PlatformFile?> pickUploadFile(
  BuildContext context, {
  UploadPickKind kind = UploadPickKind.documentOrImage,
}) async {
  FocusManager.instance.primaryFocus?.unfocus();

  final choice = await showModalBottomSheet<_UploadSource>(
    context: context,
    backgroundColor: Colors.white,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
    ),
    builder: (ctx) {
      SizeConfig.init(ctx);
      return SafeArea(
        child: Padding(
          padding: EdgeInsets.fromLTRB(
            SizeConfig.r(8),
            SizeConfig.r(8),
            SizeConfig.r(8),
            SizeConfig.r(12),
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: SizeConfig.r(40),
                  height: SizeConfig.r(4),
                  margin: EdgeInsets.only(bottom: SizeConfig.r(8)),
                  decoration: BoxDecoration(
                    color: const Color(0xFFE0E8F3),
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
                Text(
                  'Upload',
                  style: TextStyle(
                    fontSize: SizeConfig.sp(16),
                    fontWeight: FontWeight.w600,
                    color: AppColors.textDark,
                  ),
                ),
                SizedBox(height: SizeConfig.r(4)),
                Text(
                  kind == UploadPickKind.imageOnly
                      ? 'Take a photo, choose from gallery, or pick an image file.'
                      : 'Take a photo, choose from gallery, or pick a file (image or PDF).',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: SizeConfig.sp(13),
                    color: AppColors.textMedium,
                  ),
                ),
                SizedBox(height: SizeConfig.r(8)),
                ListTile(
                  leading: Icon(
                    Icons.photo_camera_outlined,
                    color: AppColors.primary,
                    size: SizeConfig.r(24),
                  ),
                  title: Text(
                    'Take photo',
                    style: TextStyle(
                      fontSize: SizeConfig.sp(15),
                      color: AppColors.textDark,
                    ),
                  ),
                  onTap: () => Navigator.pop(ctx, _UploadSource.camera),
                ),
                ListTile(
                  leading: Icon(
                    Icons.photo_library_outlined,
                    color: AppColors.primary,
                    size: SizeConfig.r(24),
                  ),
                  title: Text(
                    'Photo gallery',
                    style: TextStyle(
                      fontSize: SizeConfig.sp(15),
                      color: AppColors.textDark,
                    ),
                  ),
                  onTap: () => Navigator.pop(ctx, _UploadSource.gallery),
                ),
                ListTile(
                  leading: Icon(
                    Icons.folder_open_outlined,
                    color: AppColors.primary,
                    size: SizeConfig.r(24),
                  ),
                  title: Text(
                    'Files',
                    style: TextStyle(
                      fontSize: SizeConfig.sp(15),
                      color: AppColors.textDark,
                    ),
                  ),
                  onTap: () => Navigator.pop(ctx, _UploadSource.files),
                ),
                ListTile(
                  title: Text(
                    'Cancel',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: SizeConfig.sp(15),
                      color: AppColors.textMedium,
                    ),
                  ),
                  onTap: () => Navigator.pop(ctx),
                ),
              ],
            ),
          ),
        ),
      );
    },
  );

  if (choice == null || !context.mounted) return null;

  switch (choice) {
    case _UploadSource.camera:
      return _fromImageSource(ImageSource.camera);
    case _UploadSource.gallery:
      return _fromImageSource(ImageSource.gallery);
    case _UploadSource.files:
      return _fromFilePicker(kind);
  }
}

enum _UploadSource { camera, gallery, files }

Future<PlatformFile?> _fromImageSource(ImageSource source) async {
  final picker = ImagePicker();
  final xFile = await picker.pickImage(
    source: source,
    imageQuality: 85,
    maxWidth: 2400,
  );
  if (xFile == null) return null;
  return _platformFileFromPath(xFile.path, preferredName: xFile.name);
}

Future<PlatformFile?> _fromFilePicker(UploadPickKind kind) async {
  final result = await FilePicker.platform.pickFiles(
    type: kind == UploadPickKind.imageOnly ? FileType.image : FileType.custom,
    allowedExtensions: kind == UploadPickKind.imageOnly
        ? null
        : const ['jpg', 'jpeg', 'png', 'pdf', 'webp'],
    allowMultiple: false,
    withData: false,
    withReadStream: false,
  );
  if (result == null || result.files.isEmpty) return null;
  return result.files.first;
}

Future<PlatformFile?> _platformFileFromPath(
  String path, {
  String? preferredName,
}) async {
  final file = File(path);
  if (!await file.exists()) return null;
  final size = await file.length();
  final name = (preferredName != null && preferredName.trim().isNotEmpty)
      ? preferredName.trim()
      : p.basename(path);
  return PlatformFile(name: name, path: path, size: size);
}
