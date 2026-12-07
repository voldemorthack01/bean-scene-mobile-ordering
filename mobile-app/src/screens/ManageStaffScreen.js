import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions
} from 'react-native'
import {
  ActivityIndicator,
  Button,
  Card,
  Chip,
  Dialog,
  HelperText,
  Icon,
  IconButton,
  Portal,
  Snackbar,
  Switch,
  Text,
  TextInput
} from 'react-native-paper'
import * as staffApi from '../api/staffApi.js'
import { useAuth } from '../context/AuthContext.js'
import { useNetwork } from '../context/NetworkContext.js'
import { BEAN_SCENE_COLORS, BEAN_SCENE_FONTS } from '../theme/beanSceneTheme.js'

const ROLE_OPTIONS = ['Staff', 'Manager']
const LANDSCAPE_COLUMN_BREAKPOINT = 760
const DELETE_RED = '#B3261E'
const ACTIVE_GREEN = '#2E7D32'
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Validates a staff password against the backend Bean Scene policy:
 * minimum 8 characters, at least 1 uppercase, 1 lowercase, 1 number, and 1 symbol.
 *
 * @param {string} password - Candidate password string.
 * @returns {{ isValid: boolean, errors: string[], message: string }} Validation summary.
 */
function validateStaffPassword (password) {
  const errors = []

  if (typeof password !== 'string' || password.length < 8) {
    errors.push('At least 8 characters')
  }

  if (typeof password === 'string') {
    if (!/[A-Z]/.test(password)) {
      errors.push('1 uppercase letter')
    }
    if (!/[a-z]/.test(password)) {
      errors.push('1 lowercase letter')
    }
    if (!/[0-9]/.test(password)) {
      errors.push('1 number')
    }
    if (!/[^A-Za-z0-9\s]/.test(password)) {
      errors.push('1 symbol')
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    message: errors.length > 0 ? `Password requires: ${errors.join(', ')}.` : ''
  }
}

/**
 * Extracts a readable error message from an ApiError or generic Error.
 *
 * @param {unknown} err - Thrown error instance.
 * @param {string} fallback - Default message when none is provided.
 * @returns {string} User-facing error string.
 */
function extractErrorMessage (err, fallback) {
  if (err && typeof err === 'object') {
    if (Array.isArray(err.details) && err.details.length > 0) {
      return err.details.join('; ')
    }
    if (typeof err.message === 'string' && err.message.trim()) {
      return err.message.trim()
    }
  }
  return fallback
}

/**
 * Builds initial form state for the Add/Edit Staff dialog.
 *
 * @param {import('../models/StaffUserModel.js').default|null} staffMember - Existing staff model or null for create.
 * @returns {Object} Form field state.
 */
function createInitialStaffForm (staffMember) {
  if (!staffMember) {
    return {
      firstName: '',
      lastName: '',
      email: '',
      role: 'Staff',
      isActive: true,
      password: ''
    }
  }

  return {
    firstName: staffMember.firstName || '',
    lastName: staffMember.lastName || '',
    email: staffMember.email || '',
    role: staffMember.role || 'Staff',
    isActive: Boolean(staffMember.isActive),
    password: ''
  }
}

/**
 * Manager screen providing full CRUD for Bean Scene staff and manager accounts,
 * role/active badges, self-deletion protection, and password policy validation.
 *
 * @returns {React.JSX.Element} Manage Staff screen.
 */
export default function ManageStaffScreen () {
  const { user } = useAuth()
  const { isOffline } = useNetwork()
  const { width } = useWindowDimensions()
  const numColumns = width >= LANDSCAPE_COLUMN_BREAKPOINT ? 2 : 1

  const [staffList, setStaffList] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [loadError, setLoadError] = useState('')

  const [dialogVisible, setDialogVisible] = useState(false)
  const [editingStaff, setEditingStaff] = useState(null)
  const [staffForm, setStaffForm] = useState(() => createInitialStaffForm(null))
  const [showPassword, setShowPassword] = useState(false)
  const [dialogError, setDialogError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteDialogError, setDeleteDialogError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  const [snackbarMessage, setSnackbarMessage] = useState('')
  const activeFetchControllerRef = useRef(null)

  /**
   * Fetches all staff and manager accounts from the REST API.
   *
   * @param {{ silent?: boolean }} [options={}] - Refresh options.
   * @returns {Promise<void>}
   */
  const fetchStaff = useCallback(async ({ silent = false } = {}) => {
    if (activeFetchControllerRef.current) {
      activeFetchControllerRef.current.abort()
    }

    const controller = new AbortController()
    activeFetchControllerRef.current = controller

    if (silent) {
      setIsRefreshing(true)
    } else {
      setIsLoading(true)
    }
    setLoadError('')

    try {
      const list = await staffApi.getStaffList({ signal: controller.signal })
      if (!controller.signal.aborted) {
        setStaffList(list)
      }
    } catch (err) {
      if (controller.signal.aborted) {
        return
      }
      setLoadError(extractErrorMessage(err, 'Unable to load staff accounts.'))
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    }
  }, [])

  useEffect(() => {
    fetchStaff()
    return () => {
      if (activeFetchControllerRef.current) {
        activeFetchControllerRef.current.abort()
      }
    }
  }, [fetchStaff])

  /**
   * Opens the Add or Edit Staff dialog.
   *
   * @param {import('../models/StaffUserModel.js').default|null} [staffMember=null] - Existing account or null to create.
   * @returns {void}
   */
  function handleOpenStaffDialog (staffMember = null) {
    setEditingStaff(staffMember)
    setStaffForm(createInitialStaffForm(staffMember))
    setShowPassword(false)
    setDialogError('')
    setDialogVisible(true)
  }

  /**
   * Closes the Add/Edit Staff dialog when not saving.
   *
   * @returns {void}
   */
  function handleCloseStaffDialog () {
    if (isSaving) {
      return
    }
    setDialogVisible(false)
    setEditingStaff(null)
    setDialogError('')
  }

  const isPasswordRequired = !editingStaff
  const hasPasswordInput = staffForm.password.length > 0
  const passwordValidation = (isPasswordRequired || hasPasswordInput)
    ? validateStaffPassword(staffForm.password)
    : { isValid: true, errors: [], message: '' }

  /**
   * Validates inputs and submits create or update staff API calls.
   * Preserves dialog state on 409 duplicate email or 400 validation errors.
   *
   * @returns {Promise<void>}
   */
  async function handleSaveStaff () {
    if (isOffline) {
      setDialogError('Cannot save staff changes while offline.')
      return
    }

    const firstName = staffForm.firstName.trim()
    const lastName = staffForm.lastName.trim()
    const email = staffForm.email.trim().toLowerCase()

    if (!firstName) {
      setDialogError('First name is required.')
      return
    }
    if (!lastName) {
      setDialogError('Last name is required.')
      return
    }
    if (!email || !EMAIL_REGEX.test(email)) {
      setDialogError('Please enter a valid email address.')
      return
    }

    if (isPasswordRequired || hasPasswordInput) {
      const check = validateStaffPassword(staffForm.password)
      if (!check.isValid) {
        setDialogError(check.message)
        return
      }
    }

    const payload = {
      firstName,
      lastName,
      email,
      role: staffForm.role,
      isActive: Boolean(staffForm.isActive)
    }

    if (isPasswordRequired || hasPasswordInput) {
      payload.password = staffForm.password
    }

    setIsSaving(true)
    setDialogError('')

    try {
      if (editingStaff) {
        const updated = await staffApi.updateStaff(editingStaff.id, payload)
        if (updated) {
          setStaffList((prev) => prev.map((entry) => (entry.id === updated.id ? updated : entry)))
        }
        setSnackbarMessage(`Updated ${firstName} ${lastName}.`)
      } else {
        const created = await staffApi.createStaff(payload)
        if (created) {
          setStaffList((prev) => [created, ...prev])
        }
        setSnackbarMessage(`Created staff account for ${firstName} ${lastName}.`)
      }
      setDialogVisible(false)
      setEditingStaff(null)
    } catch (err) {
      const msg = extractErrorMessage(err, 'Unable to save staff account.')
      setDialogError(msg)
    } finally {
      setIsSaving(false)
    }
  }

  /**
   * Opens the delete confirmation dialog for a staff account.
   *
   * @param {import('../models/StaffUserModel.js').default} staffMember - Target staff account.
   * @returns {void}
   */
  function handleRequestDelete (staffMember) {
    if (user && user.id === staffMember.id) {
      return
    }
    setDeleteTarget(staffMember)
    setDeleteDialogError('')
  }

  /**
   * Closes the delete confirmation dialog.
   *
   * @returns {void}
   */
  function handleCloseDeleteDialog () {
    if (isDeleting) {
      return
    }
    setDeleteTarget(null)
    setDeleteDialogError('')
  }

  /**
   * Deletes the selected staff account via staffApi.deleteStaff.
   *
   * @returns {Promise<void>}
   */
  async function handleConfirmDelete () {
    if (!deleteTarget || isOffline) {
      return
    }

    setIsDeleting(true)
    setDeleteDialogError('')

    try {
      await staffApi.deleteStaff(deleteTarget.id)
      const deletedName = deleteTarget.getFullName() || deleteTarget.email
      setStaffList((prev) => prev.filter((entry) => entry.id !== deleteTarget.id))
      setDeleteTarget(null)
      setSnackbarMessage(`Deleted account for ${deletedName}.`)
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to delete staff account.')
      setDeleteDialogError(msg)
      setSnackbarMessage(msg)
    } finally {
      setIsDeleting(false)
    }
  }

  /**
   * Renders a single staff member management card.
   *
   * @param {{ item: import('../models/StaffUserModel.js').default }} info - FlatList item wrapper.
   * @returns {React.JSX.Element} Staff card element.
   */
  function renderStaffCard ({ item }) {
    const isManagerRole = item.isManager()
    const isCurrentUser = Boolean(user && user.id === item.id)

    return (
      <View style={numColumns > 1 ? styles.gridCell : styles.fullCell}>
        <Card style={styles.staffCard} mode='outlined'>
          <Card.Content style={styles.cardContent}>
            <View style={styles.cardTopRow}>
              <View style={styles.identityBlock}>
                <View style={styles.nameRow}>
                  <Icon
                    source={isManagerRole ? 'shield-account-outline' : 'account-outline'}
                    size={20}
                    color={BEAN_SCENE_COLORS.darkBlue}
                  />
                  <Text style={styles.staffName} numberOfLines={1}>
                    {item.getFullName() || 'Unnamed Staff'}
                  </Text>
                </View>
                <Text style={styles.staffEmail} numberOfLines={1}>
                  {item.email}
                </Text>
              </View>

              <View
                style={[
                  styles.rolePill,
                  isManagerRole ? styles.managerPill : styles.staffPill
                ]}
              >
                <Text
                  style={[
                    styles.rolePillText,
                    isManagerRole ? styles.managerPillText : styles.staffPillText
                  ]}
                >
                  {item.role}
                </Text>
              </View>
            </View>

            <View style={styles.cardBottomRow}>
              <View style={styles.badgesCluster}>
                <View
                  style={[
                    styles.statusBadge,
                    item.isActive ? styles.activeBadge : styles.inactiveBadge
                  ]}
                >
                  <Icon
                    source={item.isActive ? 'check-circle-outline' : 'alert-circle-outline'}
                    size={14}
                    color={item.isActive ? ACTIVE_GREEN : DELETE_RED}
                  />
                  <Text
                    style={[
                      styles.statusBadgeText,
                      item.isActive ? styles.activeBadgeText : styles.inactiveBadgeText
                    ]}
                  >
                    {item.isActive ? 'Active' : 'Inactive'}
                  </Text>
                </View>

                {isCurrentUser ? (
                  <View style={styles.currentUserBadge}>
                    <Text style={styles.currentUserBadgeText}>Current user</Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.actionIconsRow}>
                <IconButton
                  icon='pencil-outline'
                  iconColor={BEAN_SCENE_COLORS.midBlue}
                  size={20}
                  disabled={isOffline}
                  onPress={() => handleOpenStaffDialog(item)}
                  accessibilityLabel={`Edit ${item.getFullName()}`}
                />
                <IconButton
                  icon='delete-outline'
                  iconColor={isCurrentUser ? BEAN_SCENE_COLORS.lightGrey : DELETE_RED}
                  size={20}
                  disabled={isOffline || isCurrentUser}
                  onPress={() => handleRequestDelete(item)}
                  accessibilityLabel={
                    isCurrentUser
                      ? 'Current user cannot be deleted'
                      : `Delete ${item.getFullName()}`
                  }
                />
              </View>
            </View>
          </Card.Content>
        </Card>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerSection}>
        <View style={styles.headerTopRow}>
          <View style={styles.titleBlock}>
            <Text style={styles.screenTitle}>Manage Staff</Text>
            <Text style={styles.screenSubtitle}>
              {staffList.length} staff account{staffList.length === 1 ? '' : 's'}
            </Text>
          </View>

          <View style={styles.headerActions}>
            <IconButton
              icon='refresh'
              iconColor={BEAN_SCENE_COLORS.midBlue}
              size={22}
              disabled={isLoading || isRefreshing}
              onPress={() => fetchStaff({ silent: true })}
              accessibilityLabel='Refresh staff list'
            />
            <Button
              mode='contained'
              icon='account-plus-outline'
              buttonColor={BEAN_SCENE_COLORS.lightBlue}
              textColor={BEAN_SCENE_COLORS.white}
              disabled={isOffline}
              onPress={() => handleOpenStaffDialog(null)}
              style={styles.addButton}
              labelStyle={styles.addButtonLabel}
            >
              Add Staff
            </Button>
          </View>
        </View>

        {isOffline ? (
          <View style={styles.offlineNotice}>
            <Icon source='alert-circle-outline' size={18} color={BEAN_SCENE_COLORS.darkBlue} />
            <Text style={styles.offlineNoticeText}>
              Offline mode: creating, editing, and deleting staff accounts are disabled until connection returns.
            </Text>
          </View>
        ) : null}

        {loadError ? (
          <View style={styles.errorBanner}>
            <Icon source='alert-circle-outline' size={18} color={DELETE_RED} />
            <Text style={styles.errorBannerText}>{loadError}</Text>
          </View>
        ) : null}
      </View>

      {isLoading && !isRefreshing ? (
        <View style={styles.centeredState}>
          <ActivityIndicator size='large' color={BEAN_SCENE_COLORS.lightBlue} />
          <Text style={styles.loadingText}>Loading staff accounts...</Text>
        </View>
      ) : (
        <FlatList
          key={`staff-${numColumns}`}
          data={staffList}
          keyExtractor={(entry) => entry.id}
          numColumns={numColumns}
          renderItem={renderStaffCard}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          columnWrapperStyle={numColumns > 1 ? styles.columnWrapper : undefined}
          removeClippedSubviews={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => fetchStaff({ silent: true })}
              colors={[BEAN_SCENE_COLORS.lightBlue]}
              tintColor={BEAN_SCENE_COLORS.lightBlue}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Icon source='account-outline' size={40} color={BEAN_SCENE_COLORS.midBlue} />
              <Text style={styles.emptyTitle}>No Staff Accounts Found</Text>
              <Text style={styles.emptySubtitle}>
                Tap "Add Staff" to create a new Waitstaff or Manager account.
              </Text>
            </View>
          }
        />
      )}

      <Portal>
        {dialogVisible ? (
          <Dialog
            visible={dialogVisible}
            onDismiss={handleCloseStaffDialog}
            style={styles.dialog}
          >
            <Dialog.Title style={styles.dialogTitle}>
              {editingStaff ? 'Edit Staff Account' : 'Add Staff Account'}
            </Dialog.Title>
            <Dialog.ScrollArea style={styles.dialogScrollArea}>
              <ScrollView
                style={styles.dialogScrollView}
                contentContainerStyle={styles.dialogScrollContent}
                removeClippedSubviews={false}
                keyboardShouldPersistTaps='handled'
              >
                <View style={styles.dialogFormBody}>
                  {dialogError ? (
                    <View style={styles.dialogErrorBox}>
                      <Icon source='alert-circle-outline' size={18} color={DELETE_RED} />
                      <Text style={styles.dialogErrorText}>{dialogError}</Text>
                    </View>
                  ) : null}

                  <View style={styles.twoInputRow}>
                    <View style={styles.halfInputWrapper}>
                      <TextInput
                        label='First Name *'
                        value={staffForm.firstName}
                        onChangeText={(value) => setStaffForm((prev) => ({ ...prev, firstName: value }))}
                        mode='outlined'
                        disabled={isSaving}
                        outlineColor={BEAN_SCENE_COLORS.lightGrey}
                        activeOutlineColor={BEAN_SCENE_COLORS.lightBlue}
                        style={styles.input}
                      />
                    </View>
                    <View style={styles.halfInputWrapper}>
                      <TextInput
                        label='Last Name *'
                        value={staffForm.lastName}
                        onChangeText={(value) => setStaffForm((prev) => ({ ...prev, lastName: value }))}
                        mode='outlined'
                        disabled={isSaving}
                        outlineColor={BEAN_SCENE_COLORS.lightGrey}
                        activeOutlineColor={BEAN_SCENE_COLORS.lightBlue}
                        style={styles.input}
                      />
                    </View>
                  </View>

                  <TextInput
                    label='Email Address *'
                    value={staffForm.email}
                    onChangeText={(value) => setStaffForm((prev) => ({ ...prev, email: value }))}
                    mode='outlined'
                    autoCapitalize='none'
                    keyboardType='email-address'
                    disabled={isSaving}
                    outlineColor={BEAN_SCENE_COLORS.lightGrey}
                    activeOutlineColor={BEAN_SCENE_COLORS.lightBlue}
                    style={styles.input}
                  />

                  <Text style={styles.fieldLabel}>Role *</Text>
                  <View style={styles.chipGroup}>
                    {ROLE_OPTIONS.map((roleOption) => {
                      const selected = staffForm.role === roleOption
                      const isManagerOption = roleOption === 'Manager'
                      return (
                        <Chip
                          key={roleOption}
                          selected={selected}
                          icon={isManagerOption ? 'shield-account-outline' : 'account-outline'}
                          onPress={() => setStaffForm((prev) => ({ ...prev, role: roleOption }))}
                          style={[
                            styles.selectorChip,
                            selected && (isManagerOption ? styles.managerChipSelected : styles.staffChipSelected)
                          ]}
                          textStyle={[
                            styles.selectorChipText,
                            selected && (isManagerOption ? styles.managerPillText : styles.staffPillText)
                          ]}
                        >
                          {roleOption}
                        </Chip>
                      )
                    })}
                  </View>

                  <View style={styles.passwordHeaderRow}>
                    <Text style={styles.fieldLabel}>
                      {editingStaff ? 'New Password (leave blank to keep current)' : 'Password *'}
                    </Text>
                    <Button
                      mode='text'
                      compact
                      onPress={() => setShowPassword((prev) => !prev)}
                      textColor={BEAN_SCENE_COLORS.midBlue}
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </Button>
                  </View>

                  <TextInput
                    label={editingStaff ? 'Password (optional)' : 'Password *'}
                    value={staffForm.password}
                    onChangeText={(value) => setStaffForm((prev) => ({ ...prev, password: value }))}
                    mode='outlined'
                    secureTextEntry={!showPassword}
                    autoCapitalize='none'
                    disabled={isSaving}
                    outlineColor={BEAN_SCENE_COLORS.lightGrey}
                    activeOutlineColor={BEAN_SCENE_COLORS.lightBlue}
                    style={styles.input}
                  />

                  <HelperText
                    type={
                      (isPasswordRequired || hasPasswordInput) && !passwordValidation.isValid && hasPasswordInput
                        ? 'error'
                        : 'info'
                    }
                    style={styles.helperText}
                  >
                    {(isPasswordRequired || hasPasswordInput)
                      ? (passwordValidation.isValid
                          ? 'Password meets all Bean Scene security requirements.'
                          : `Must include: ${passwordValidation.errors.join(', ')}.`)
                      : 'Leave empty to preserve the staff member’s current password.'}
                  </HelperText>

                  <View style={styles.switchFieldRow}>
                    <View style={styles.switchFieldCopy}>
                      <Text style={styles.switchFieldTitle}>Account Active</Text>
                      <Text style={styles.switchFieldHint}>
                        Inactive staff accounts cannot sign in to the app.
                      </Text>
                    </View>
                    <Switch
                      value={staffForm.isActive}
                      onValueChange={(value) => setStaffForm((prev) => ({ ...prev, isActive: value }))}
                      disabled={isSaving}
                      color={BEAN_SCENE_COLORS.lightBlue}
                    />
                  </View>
                </View>
              </ScrollView>
            </Dialog.ScrollArea>
            <Dialog.Actions>
              <View style={styles.dialogActionsRow}>
                <Button
                  onPress={handleCloseStaffDialog}
                  disabled={isSaving}
                  textColor={BEAN_SCENE_COLORS.midBlue}
                >
                  Cancel
                </Button>
                <Button
                  mode='contained'
                  onPress={handleSaveStaff}
                  loading={isSaving}
                  disabled={isSaving || isOffline}
                  buttonColor={BEAN_SCENE_COLORS.lightBlue}
                  textColor={BEAN_SCENE_COLORS.white}
                >
                  {editingStaff ? 'Save Changes' : 'Create Staff'}
                </Button>
              </View>
            </Dialog.Actions>
          </Dialog>
        ) : null}

        {deleteTarget ? (
          <Dialog
            visible={Boolean(deleteTarget)}
            onDismiss={handleCloseDeleteDialog}
            style={styles.dialog}
          >
            <Dialog.Title style={styles.dialogTitle}>Delete Staff Account?</Dialog.Title>
            <Dialog.Content>
              <View style={styles.dialogFormBody}>
                <Text style={styles.deleteConfirmText}>
                  Are you sure you want to delete "{deleteTarget.getFullName()}" ({deleteTarget.email})? This action cannot be undone.
                </Text>
                {deleteDialogError ? (
                  <View style={styles.dialogErrorBox}>
                    <Icon source='alert-circle-outline' size={18} color={DELETE_RED} />
                    <Text style={styles.dialogErrorText}>{deleteDialogError}</Text>
                  </View>
                ) : null}
              </View>
            </Dialog.Content>
            <Dialog.Actions>
              <View style={styles.dialogActionsRow}>
                <Button
                  onPress={handleCloseDeleteDialog}
                  disabled={isDeleting}
                  textColor={BEAN_SCENE_COLORS.midBlue}
                >
                  Cancel
                </Button>
                <Button
                  mode='contained'
                  onPress={handleConfirmDelete}
                  loading={isDeleting}
                  disabled={isDeleting || isOffline}
                  buttonColor={DELETE_RED}
                  textColor={BEAN_SCENE_COLORS.white}
                >
                  Delete
                </Button>
              </View>
            </Dialog.Actions>
          </Dialog>
        ) : null}
      </Portal>

      <Snackbar
        visible={Boolean(snackbarMessage)}
        onDismiss={() => setSnackbarMessage('')}
        duration={3500}
        style={styles.snackbar}
        action={{
          label: 'Dismiss',
          textColor: BEAN_SCENE_COLORS.gold,
          onPress: () => setSnackbarMessage('')
        }}
      >
        {snackbarMessage}
      </Snackbar>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#F7FAFB'
  },
  headerSection: {
    backgroundColor: BEAN_SCENE_COLORS.white,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: BEAN_SCENE_COLORS.lightGrey,
    gap: 12
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10
  },
  titleBlock: {
    flexShrink: 1,
    minWidth: 0
  },
  screenTitle: {
    fontFamily: BEAN_SCENE_FONTS.light,
    fontSize: 24,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  screenSubtitle: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.midBlue
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  addButton: {
    borderRadius: 8
  },
  addButtonLabel: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13
  },
  offlineNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: BEAN_SCENE_COLORS.paleGold,
    borderWidth: 1,
    borderColor: BEAN_SCENE_COLORS.gold,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  offlineNoticeText: {
    flex: 1,
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FDECEA',
    borderWidth: 1,
    borderColor: '#F5C2C0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  errorBannerText: {
    flex: 1,
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    color: DELETE_RED
  },
  centeredState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    padding: 24
  },
  loadingText: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 14,
    color: BEAN_SCENE_COLORS.midBlue
  },
  list: {
    flex: 1,
    minWidth: 0
  },
  listContent: {
    padding: 16,
    paddingBottom: 92,
    gap: 12
  },
  columnWrapper: {
    gap: 12
  },
  fullCell: {
    width: '100%'
  },
  gridCell: {
    flex: 1,
    minWidth: 0
  },
  staffCard: {
    backgroundColor: BEAN_SCENE_COLORS.white,
    borderColor: BEAN_SCENE_COLORS.lightGrey,
    borderRadius: 10
  },
  cardContent: {
    gap: 10
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10
  },
  identityBlock: {
    flex: 1,
    minWidth: 0,
    gap: 4
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  staffName: {
    flex: 1,
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 16,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  staffEmail: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.midBlue
  },
  rolePill: {
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 4
  },
  managerPill: {
    backgroundColor: BEAN_SCENE_COLORS.gold
  },
  staffPill: {
    backgroundColor: BEAN_SCENE_COLORS.lightBlue
  },
  rolePillText: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13
  },
  managerPillText: {
    color: BEAN_SCENE_COLORS.darkBlue
  },
  staffPillText: {
    color: BEAN_SCENE_COLORS.white
  },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: BEAN_SCENE_COLORS.lightGrey,
    paddingTop: 8
  },
  badgesCluster: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3
  },
  activeBadge: {
    backgroundColor: '#E8F5E9'
  },
  inactiveBadge: {
    backgroundColor: '#FDECEA'
  },
  statusBadgeText: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13
  },
  activeBadgeText: {
    color: ACTIVE_GREEN
  },
  inactiveBadgeText: {
    color: DELETE_RED
  },
  currentUserBadge: {
    backgroundColor: BEAN_SCENE_COLORS.paleGold,
    borderColor: BEAN_SCENE_COLORS.darkGold,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2
  },
  currentUserBadgeText: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  actionIconsRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
    gap: 8
  },
  emptyTitle: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 17,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  emptySubtitle: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 14,
    color: BEAN_SCENE_COLORS.midBlue,
    textAlign: 'center'
  },
  dialog: {
    backgroundColor: BEAN_SCENE_COLORS.white,
    maxWidth: 540,
    width: '92%',
    alignSelf: 'center'
  },
  dialogTitle: {
    fontFamily: BEAN_SCENE_FONTS.light,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  dialogScrollArea: {
    maxHeight: 440,
    paddingHorizontal: 0
  },
  dialogScrollView: {
    flexGrow: 0,
    minWidth: 0
  },
  dialogScrollContent: {
    paddingHorizontal: 20,
    paddingVertical: 8
  },
  dialogFormBody: {
    gap: 10
  },
  dialogErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FDECEA',
    borderWidth: 1,
    borderColor: '#F5C2C0',
    borderRadius: 8,
    padding: 10
  },
  dialogErrorText: {
    flex: 1,
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: DELETE_RED
  },
  twoInputRow: {
    flexDirection: 'row',
    gap: 10
  },
  halfInputWrapper: {
    flex: 1,
    minWidth: 0
  },
  input: {
    backgroundColor: BEAN_SCENE_COLORS.white
  },
  fieldLabel: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.darkBlue,
    marginTop: 4
  },
  passwordHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4
  },
  chipGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  selectorChip: {
    backgroundColor: '#F0F5F7',
    borderColor: BEAN_SCENE_COLORS.lightGrey,
    borderWidth: 1
  },
  managerChipSelected: {
    backgroundColor: BEAN_SCENE_COLORS.gold,
    borderColor: BEAN_SCENE_COLORS.darkGold
  },
  staffChipSelected: {
    backgroundColor: BEAN_SCENE_COLORS.lightBlue,
    borderColor: BEAN_SCENE_COLORS.lightBlue
  },
  selectorChipText: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  helperText: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    paddingHorizontal: 0
  },
  switchFieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: '#F7FAFB',
    borderWidth: 1,
    borderColor: BEAN_SCENE_COLORS.lightGrey,
    borderRadius: 8,
    padding: 12,
    marginTop: 4
  },
  switchFieldCopy: {
    flex: 1,
    minWidth: 0
  },
  switchFieldTitle: {
    fontFamily: BEAN_SCENE_FONTS.semiBold,
    fontSize: 14,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  switchFieldHint: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 13,
    color: BEAN_SCENE_COLORS.midBlue
  },
  deleteConfirmText: {
    fontFamily: BEAN_SCENE_FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: BEAN_SCENE_COLORS.darkBlue
  },
  dialogActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  snackbar: {
    backgroundColor: BEAN_SCENE_COLORS.darkBlue
  }
})
