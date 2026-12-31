import 'dart:typed_data';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';

import '../models/admission_models.dart';
import '../services/erp_api_client.dart';
import '../theme/erp_theme.dart';

class AdmissionsPortalScreen extends StatefulWidget {
  const AdmissionsPortalScreen({
    super.key,
    required this.apiClient,
    required this.session,
    required this.themeMode,
    required this.onToggleTheme,
    required this.onLogout,
  });

  final ErpApiClient apiClient;
  final ErpSession session;
  final ThemeMode themeMode;
  final VoidCallback onToggleTheme;
  final VoidCallback onLogout;

  @override
  State<AdmissionsPortalScreen> createState() => _AdmissionsPortalScreenState();
}

class _AdmissionsPortalScreenState extends State<AdmissionsPortalScreen> {
  int _selectedNav = 0;
  int _selectedStageStep = 1;
  bool _loading = true;
  bool _busy = false;
  String? _error;
  String? _notice;

  AdmissionMetadata? _metadata;
  List<AdmissionApplication> _applications = const [];

  final _newAppFormKey = GlobalKey<FormState>();
  final _nameCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _yearCtrl = TextEditingController(text: '2026');
  final _tenthCtrl = TextEditingController();
  final _twelfthCtrl = TextEditingController();
  final _entranceCtrl = TextEditingController();
  String _department = 'Computer Science';
  String _admissionType = 'JEE';
  Uint8List? _marksheetBytes;
  String? _marksheetName;
  Uint8List? _aadhaarBytes;
  String? _aadhaarName;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _phoneCtrl.dispose();
    _emailCtrl.dispose();
    _yearCtrl.dispose();
    _tenthCtrl.dispose();
    _twelfthCtrl.dispose();
    _entranceCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadData() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final results = await Future.wait([
        widget.apiClient.fetchMetadata(widget.session.token),
        widget.apiClient.listApplications(widget.session.token),
      ]);
      if (!mounted) return;
      final meta = results[0] as AdmissionMetadata;
      final apps = results[1] as List<AdmissionApplication>;
      setState(() {
        _metadata = meta;
        _applications = apps;
        if (meta.departments.isNotEmpty &&
            !meta.departments.any((d) => d.department == _department)) {
          _department = meta.departments.first.department;
        }
      });
    } on ErpApiException catch (ex) {
      if (!mounted) return;
      setState(() => _error = ex.message);
    } catch (_) {
      if (!mounted) return;
      setState(() => _error = 'Unable to load admissions data from API Gateway.');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _pickFile(bool isMarksheet) async {
    final result = await FilePicker.platform.pickFiles(
      withData: true,
      type: FileType.custom,
      allowedExtensions: const ['pdf', 'png', 'jpg', 'jpeg', 'webp'],
    );
    if (result == null || result.files.isEmpty) return;
    final picked = result.files.first;
    if (picked.bytes == null) return;
    setState(() {
      if (isMarksheet) {
        _marksheetBytes = picked.bytes;
        _marksheetName = picked.name;
      } else {
        _aadhaarBytes = picked.bytes;
        _aadhaarName = picked.name;
      }
    });
  }

  Future<void> _submitNewApplication() async {
    if (!_newAppFormKey.currentState!.validate()) return;
    setState(() {
      _busy = true;
      _error = null;
      _notice = null;
    });
    try {
      final created = await widget.apiClient.submitApplication(
        token: widget.session.token,
        applicantName: _nameCtrl.text,
        phone: _phoneCtrl.text,
        email: _emailCtrl.text,
        department: _department,
        admissionYear: int.tryParse(_yearCtrl.text.trim()) ?? 2026,
        admissionType: _admissionType,
        tenthMarks: _tenthCtrl.text,
        twelfthMarks: _twelfthCtrl.text,
        entranceScore: _entranceCtrl.text.trim().isEmpty
            ? null
            : double.tryParse(_entranceCtrl.text.trim()),
      );
      if (_marksheetBytes != null || _aadhaarBytes != null) {
        await widget.apiClient.uploadDocuments(
          token: widget.session.token,
          applicationId: created.id,
          marksheetBytes: _marksheetBytes,
          marksheetName: _marksheetName,
          aadhaarBytes: _aadhaarBytes,
          aadhaarName: _aadhaarName,
        );
      }
      if (!mounted) return;
      _nameCtrl.clear();
      _phoneCtrl.clear();
      _emailCtrl.clear();
      _tenthCtrl.clear();
      _twelfthCtrl.clear();
      _entranceCtrl.clear();
      setState(() {
        _marksheetBytes = null;
        _marksheetName = null;
        _aadhaarBytes = null;
        _aadhaarName = null;
        _notice = 'Application APP-${created.id} submitted -> APPLIED.';
        _selectedNav = 2;
      });
      await _loadData();
    } on ErpApiException catch (ex) {
      if (!mounted) return;
      setState(() => _error = ex.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _verifyDialog(AdmissionApplication app) async {
    bool idOk = true;
    bool acadOk = true;
    bool eligOk = true;
    final noteCtrl = TextEditingController();
    final formKey = GlobalKey<FormState>();

    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: Text('Verify APP-${app.id}'),
          content: Form(
            key: formKey,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                CheckboxListTile(
                  value: idOk,
                  onChanged: (v) => setDialogState(() => idOk = v ?? false),
                  title: const Text('Identity verified'),
                ),
                CheckboxListTile(
                  value: acadOk,
                  onChanged: (v) => setDialogState(() => acadOk = v ?? false),
                  title: const Text('Academic records verified'),
                ),
                CheckboxListTile(
                  value: eligOk,
                  onChanged: (v) => setDialogState(() => eligOk = v ?? false),
                  title: const Text('Eligibility verified'),
                ),
                const SizedBox(height: 8),
                TextFormField(
                  controller: noteCtrl,
                  maxLines: 2,
                  decoration: const InputDecoration(
                    labelText: 'Supporting review note (min 8 chars)',
                  ),
                  validator: (v) =>
                      v == null || v.trim().length < 8 ? 'Enter at least 8 characters' : null,
                ),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
            ElevatedButton(
              onPressed: () {
                if (!idOk || !acadOk || !eligOk) return;
                if (formKey.currentState!.validate()) Navigator.pop(ctx, true);
              },
              child: const Text('Submit -> DOCS_VERIFIED'),
            ),
          ],
        ),
      ),
    );
    final note = noteCtrl.text;
    noteCtrl.dispose();
    if (confirmed != true) return;

    setState(() {
      _busy = true;
      _error = null;
      _notice = null;
    });
    try {
      await widget.apiClient.verifyApplication(
        token: widget.session.token,
        applicationId: app.id,
        identityReviewed: idOk,
        academicsReviewed: acadOk,
        eligibilityReviewed: eligOk,
        note: note,
      );
      if (!mounted) return;
      setState(() => _notice = 'APP-${app.id} verified -> DOCS_VERIFIED.');
      await _loadData();
    } on ErpApiException catch (ex) {
      if (!mounted) return;
      setState(() => _error = ex.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _approveMeritDialog(AdmissionApplication app) async {
    final rankCtrl = TextEditingController();
    final formKey = GlobalKey<FormState>();

    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Merit Approval · APP-${app.id}'),
        content: Form(
          key: formKey,
          child: TextFormField(
            controller: rankCtrl,
            keyboardType: TextInputType.number,
            decoration: const InputDecoration(labelText: 'Merit Rank (positive integer)'),
            validator: (v) {
              final parsed = int.tryParse((v ?? '').trim());
              if (parsed == null || parsed < 1) return 'Enter rank >= 1';
              return null;
            },
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          ElevatedButton(
            onPressed: () {
              if (formKey.currentState!.validate()) Navigator.pop(ctx, true);
            },
            child: const Text('Approve -> MERIT_APPROVED'),
          ),
        ],
      ),
    );
    final rank = int.tryParse(rankCtrl.text.trim()) ?? 0;
    rankCtrl.dispose();
    if (confirmed != true || rank < 1) return;

    setState(() {
      _busy = true;
      _error = null;
      _notice = null;
    });
    try {
      await widget.apiClient.approveMerit(
        token: widget.session.token,
        applicationId: app.id,
        rank: rank,
      );
      if (!mounted) return;
      setState(() => _notice = 'APP-${app.id} merit approved -> MERIT_APPROVED.');
      await _loadData();
    } on ErpApiException catch (ex) {
      if (!mounted) return;
      setState(() => _error = ex.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _runDemoPayment(AdmissionApplication app) async {
    setState(() {
      _busy = true;
      _error = null;
      _notice = null;
    });
    try {
      final orderResp = await widget.apiClient.beginDemoPayment(
        token: widget.session.token,
        applicationId: app.id,
      );
      final order = (orderResp['order'] as Map<String, dynamic>?) ?? const {};
      if (order['devStubMode'] == true) {
        await widget.apiClient.captureSimulatedDemoPayment(
          token: widget.session.token,
          order: order,
        );
        if (!mounted) return;
        setState(() => _notice = 'Simulated demo payment (₹15,000) captured for APP-${app.id}.');
      } else {
        if (!mounted) return;
        setState(() => _notice = 'Payment order ${order['orderId']} created -> PAYMENT_PENDING.');
      }
      await _loadData();
    } on ErpApiException catch (ex) {
      if (!mounted) return;
      setState(() => _error = ex.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _finalizeEnrollment(AdmissionApplication app) async {
    setState(() {
      _busy = true;
      _error = null;
      _notice = null;
    });
    try {
      final result = await widget.apiClient.finalizeEnrollment(
        token: widget.session.token,
        applicationId: app.id,
      );
      if (!mounted) return;
      setState(() {
        _notice =
            'Enrolled ${result['universityId']} (Onboarding Code: ${result['verificationCode'] ?? 'Issued'}) -> ENROLLED.';
      });
      await _loadData();
    } on ErpApiException catch (ex) {
      if (!mounted) return;
      setState(() => _error = ex.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final isDark = theme.brightness == Brightness.dark;

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            Hero(
              tag: 'klu-crest',
              child: Container(
                width: 34,
                height: 34,
                decoration: BoxDecoration(
                  color: colors.primary,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Icon(Icons.account_balance_rounded, color: colors.onPrimary, size: 18),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'New Admission Workflow — KL-ERP',
                    style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w800),
                    overflow: TextOverflow.ellipsis,
                  ),
                  Text(
                    '${widget.session.username} · ${widget.session.role}',
                    style: theme.textTheme.labelSmall?.copyWith(color: colors.onSurfaceVariant),
                  ),
                ],
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Refresh admissions',
            onPressed: _loadData,
            icon: const Icon(Icons.refresh_rounded),
          ),
          IconButton(
            tooltip: isDark ? 'Switch to light theme' : 'Switch to dark theme',
            onPressed: widget.onToggleTheme,
            icon: Icon(isDark ? Icons.light_mode_outlined : Icons.dark_mode_outlined),
          ),
          IconButton(
            tooltip: 'Sign out',
            onPressed: widget.onLogout,
            icon: const Icon(Icons.logout_rounded),
          ),
        ],
      ),
      body: SafeArea(
        child: Column(
          children: [
            if (_error != null)
              Container(
                width: double.infinity,
                color: colors.error.withValues(alpha: 0.12),
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                child: Text(_error!, style: TextStyle(color: colors.error, fontWeight: FontWeight.w700)),
              ),
            if (_notice != null)
              Container(
                width: double.infinity,
                color: colors.tertiary.withValues(alpha: 0.12),
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                child: Text(_notice!, style: TextStyle(color: colors.tertiary, fontWeight: FontWeight.w700)),
              ),
            Expanded(
              child: _loading
                  ? const Center(child: CircularProgressIndicator())
                  : IndexedStack(
                      index: _selectedNav,
                      children: [
                        _buildWorkflowTab(context),
                        _buildNewApplicationTab(context),
                        _buildVerifyAndMeritTab(context),
                        _buildFinanceAndEnrollTab(context),
                      ],
                    ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _selectedNav,
        onDestinationSelected: (idx) => setState(() => _selectedNav = idx),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.account_tree_outlined), label: '7-Step Flow'),
          NavigationDestination(icon: Icon(Icons.person_add_alt_1_outlined), label: 'New App'),
          NavigationDestination(icon: Icon(Icons.verified_outlined), label: 'Verify & Merit'),
          NavigationDestination(icon: Icon(Icons.payments_outlined), label: 'Fee & Enroll'),
        ],
      ),
    );
  }

  Widget _buildWorkflowTab(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final stage = AdmissionWorkflowStageInfo.all.firstWhere(
      (s) => s.step == _selectedStageStep,
      orElse: () => AdmissionWorkflowStageInfo.all.first,
    );

    return ListView(
      padding: const EdgeInsets.all(ErpTokens.spaceMd),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(ErpTokens.spaceMd),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Admission-to-Activation Pipeline (${_applications.length} applications)',
                  style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 6),
                Text(
                  'Tap any stage below to inspect role ownership, transitions, and pending/demo boundaries.',
                  style: theme.textTheme.bodySmall?.copyWith(color: colors.onSurfaceVariant),
                ),
                const SizedBox(height: ErpTokens.spaceMd),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: AdmissionWorkflowStageInfo.all.map((item) {
                    final selected = item.step == _selectedStageStep;
                    return ChoiceChip(
                      selected: selected,
                      label: Text('${item.step}. ${item.title}'),
                      onSelected: (_) => setState(() => _selectedStageStep = item.step),
                    );
                  }).toList(),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: ErpTokens.spaceMd),
        AnimatedContainer(
          duration: const Duration(milliseconds: 220),
          decoration: BoxDecoration(
            color: colors.surface,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: colors.primary, width: 1.5),
          ),
          padding: const EdgeInsets.all(ErpTokens.spaceLg),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Text(
                      '${stage.step}. ${stage.title}',
                      style: theme.textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800),
                    ),
                  ),
                  Chip(label: Text(stage.statusBadge)),
                ],
              ),
              Text(
                'Owner: ${stage.actor}',
                style: theme.textTheme.labelMedium?.copyWith(
                  color: colors.secondary,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: ErpTokens.spaceMd),
              ...stage.bullets.map(
                (b) => Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Icon(Icons.check_circle_outline, size: 18, color: colors.tertiary),
                      const SizedBox(width: 8),
                      Expanded(child: Text(b)),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: ErpTokens.spaceMd),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(ErpTokens.spaceMd),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(Icons.info_outline_rounded, color: colors.secondary),
                const SizedBox(width: 10),
                const Expanded(
                  child: Text(
                    'The admission-to-activation flow has been tested successfully. Automatic seat reservation, batch allocation and term fee setup directly from admission are still pending. Demo payments are simulated, not real university transactions.',
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildNewApplicationTab(BuildContext context) {
    final theme = Theme.of(context);
    final depts = _metadata?.departments ?? const [DepartmentOption(department: 'Computer Science', code: '01')];

    return SingleChildScrollView(
      padding: const EdgeInsets.all(ErpTokens.spaceMd),
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(ErpTokens.spaceLg),
          child: Form(
            key: _newAppFormKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  '1. Application Creation — Admission Desk',
                  style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: AdmissionTypeChoice.all.map((choice) {
                    return ChoiceChip(
                      selected: _admissionType == choice.value,
                      label: Text(choice.label),
                      onSelected: (_) => setState(() => _admissionType = choice.value),
                    );
                  }).toList(),
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _nameCtrl,
                  decoration: const InputDecoration(labelText: 'Applicant Full Name *'),
                  validator: (v) => v == null || v.trim().isEmpty ? 'Required' : null,
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: _phoneCtrl,
                  decoration: const InputDecoration(labelText: 'Mobile Phone *'),
                  validator: (v) => v == null || v.trim().length < 7 ? 'Enter valid phone' : null,
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: _emailCtrl,
                  decoration: const InputDecoration(labelText: 'Personal Email *'),
                  validator: (v) => v == null || !v.contains('@') ? 'Enter valid email' : null,
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  initialValue: _department,
                  decoration: const InputDecoration(labelText: 'Department *'),
                  items: depts
                      .map((d) => DropdownMenuItem(value: d.department, child: Text('${d.department} (${d.code})')))
                      .toList(),
                  onChanged: (val) => setState(() => _department = val ?? _department),
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: _yearCtrl,
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(labelText: 'Admission Year *'),
                  validator: (v) => int.tryParse((v ?? '').trim()) == null ? 'Enter valid year' : null,
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: _tenthCtrl,
                  decoration: const InputDecoration(labelText: '10th Marks / Percentage *'),
                  validator: (v) => v == null || v.trim().isEmpty ? 'Required' : null,
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: _twelfthCtrl,
                  decoration: const InputDecoration(labelText: '12th Marks / Percentage *'),
                  validator: (v) => v == null || v.trim().isEmpty ? 'Required' : null,
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: _entranceCtrl,
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(labelText: 'Entrance Score (Optional)'),
                ),
                const SizedBox(height: 16),
                Wrap(
                  spacing: 12,
                  runSpacing: 8,
                  children: [
                    OutlinedButton.icon(
                      onPressed: () => _pickFile(true),
                      icon: const Icon(Icons.upload_file_outlined),
                      label: Text(_marksheetName ?? 'Attach Marksheet'),
                    ),
                    OutlinedButton.icon(
                      onPressed: () => _pickFile(false),
                      icon: const Icon(Icons.badge_outlined),
                      label: Text(_aadhaarName ?? 'Attach Aadhaar Card'),
                    ),
                  ],
                ),
                const SizedBox(height: 20),
                ElevatedButton.icon(
                  onPressed: _busy ? null : _submitNewApplication,
                  icon: const Icon(Icons.send_rounded),
                  label: Text(_busy ? 'Submitting...' : 'Submit Application -> APPLIED'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildVerifyAndMeritTab(BuildContext context) {
    final pending = _applications
        .where((a) => a.status == 'APPLIED' || a.status == 'DOCS_VERIFIED')
        .toList();
    if (pending.isEmpty) {
      return const Center(child: Text('No applications awaiting verification or merit approval.'));
    }

    return ListView.separated(
      padding: const EdgeInsets.all(ErpTokens.spaceMd),
      itemCount: pending.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (context, index) {
        final app = pending[index];
        final isApplied = app.status == 'APPLIED';
        final canApproveDifferentOfficer =
            app.verifiedBy != null && app.verifiedBy!.toLowerCase() != widget.session.username.toLowerCase();

        return Card(
          child: Padding(
            padding: const EdgeInsets.all(ErpTokens.spaceMd),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('APP-${app.id} · ${app.applicantName}',
                    style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w800)),
                const SizedBox(height: 4),
                Text('${app.department} · ${app.admissionType} · Status: ${app.status}'),
                Text('10th: ${app.tenthMarks} · 12th: ${app.twelfthMarks} · Docs: '
                    '${app.hasMarksheet ? 'Marksheet ✓' : 'No Marksheet'}, ${app.hasAadhaar ? 'Aadhaar ✓' : 'No Aadhaar'}'),
                const SizedBox(height: 10),
                if (isApplied)
                  ElevatedButton.icon(
                    onPressed: _busy ? null : () => _verifyDialog(app),
                    icon: const Icon(Icons.fact_check_outlined),
                    label: const Text('2. Record Verification -> DOCS_VERIFIED'),
                  )
                else ...[
                  Text('Verified by: ${app.verifiedBy}. A different officer/Admin must approve.'),
                  const SizedBox(height: 8),
                  ElevatedButton.icon(
                    onPressed: _busy || !canApproveDifferentOfficer ? null : () => _approveMeritDialog(app),
                    icon: const Icon(Icons.military_tech_outlined),
                    label: Text(canApproveDifferentOfficer
                        ? '3. Approve Merit -> MERIT_APPROVED'
                        : 'SoD Lock: Different Officer Required'),
                  ),
                ],
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildFinanceAndEnrollTab(BuildContext context) {
    final rows = _applications
        .where((a) => ['MERIT_APPROVED', 'PAYMENT_PENDING', 'ENROLLED'].contains(a.status))
        .toList();
    if (rows.isEmpty) {
      return const Center(child: Text('No merit-approved or enrolled applications yet.'));
    }

    return ListView.separated(
      padding: const EdgeInsets.all(ErpTokens.spaceMd),
      itemCount: rows.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (context, index) {
        final app = rows[index];
        return Card(
          child: Padding(
            padding: const EdgeInsets.all(ErpTokens.spaceMd),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('APP-${app.id} · ${app.applicantName}',
                    style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w800)),
                Text('Stage: ${app.status} · Payment: ${app.paymentStatus} · Fee: ₹${app.registrationFeeAmount.toStringAsFixed(0)}'),
                if (app.enrolledStudentId != null)
                  Text('University ID: ${app.enrolledStudentId} · Receipt: ${app.receiptNo ?? 'Synced'}',
                      style: TextStyle(color: Theme.of(context).colorScheme.tertiary, fontWeight: FontWeight.w700)),
                const SizedBox(height: 10),
                if (app.paymentStatus != 'PAID')
                  ElevatedButton.icon(
                    onPressed: _busy ? null : () => _runDemoPayment(app),
                    icon: const Icon(Icons.payments_outlined),
                    label: const Text('4. Generate ₹15,000 Demo Fee & Pay'),
                  )
                else if (app.enrolledStudentId == null)
                  ElevatedButton.icon(
                    onPressed: _busy ? null : () => _finalizeEnrollment(app),
                    icon: const Icon(Icons.school_outlined),
                    label: const Text('5. Confirm Enrollment -> ENROLLED'),
                  ),
              ],
            ),
          ),
        );
      },
    );
  }
}
