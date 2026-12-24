import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:rideroster/users/auth/componenet/register_widgets.dart';
import 'package:rideroster/utils/media_file_picker.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('registration fields move focus and dismiss on outside tap', (
    tester,
  ) async {
    final firstController = TextEditingController();
    final secondController = TextEditingController();
    addTearDown(firstController.dispose);
    addTearDown(secondController.dispose);

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Column(
            children: [
              RegField(controller: firstController, hintText: 'First field'),
              RegField(controller: secondController, hintText: 'Second field'),
              const Text('Outside'),
            ],
          ),
        ),
      ),
    );

    final fields = find.byType(EditableText);
    await tester.tap(fields.first);
    await tester.pump();
    expect(
      tester.widget<EditableText>(fields.first).focusNode.hasFocus,
      isTrue,
    );

    await tester.tap(fields.last);
    await tester.pump();
    expect(
      tester.widget<EditableText>(fields.first).focusNode.hasFocus,
      isFalse,
    );
    expect(tester.widget<EditableText>(fields.last).focusNode.hasFocus, isTrue);

    await tester.tap(find.text('Outside'));
    await tester.pump();
    expect(
      tester.widget<EditableText>(fields.last).focusNode.hasFocus,
      isFalse,
    );
  });

  testWidgets('upload choices appear after dismissing the focused field', (
    tester,
  ) async {
    final focusNode = FocusNode();
    addTearDown(focusNode.dispose);

    await tester.pumpWidget(
      MaterialApp(
        home: Builder(
          builder: (context) => Scaffold(
            body: Column(
              children: [
                TextField(focusNode: focusNode),
                ElevatedButton(
                  onPressed: () async => pickUploadFile(context),
                  child: const Text('Upload document'),
                ),
              ],
            ),
          ),
        ),
      ),
    );

    await tester.tap(find.byType(TextField));
    await tester.pump();
    expect(focusNode.hasFocus, isTrue);

    await tester.tap(find.text('Upload document'));
    await tester.pumpAndSettle();
    expect(focusNode.hasFocus, isFalse);
    expect(find.text('Take photo'), findsOneWidget);
    expect(find.text('Photo gallery'), findsOneWidget);
    expect(find.text('Files'), findsOneWidget);
  });
}
