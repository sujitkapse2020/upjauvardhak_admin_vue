<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import { API_BASE_URL } from '@/config/api'

const router = useRouter()

const users = ref([])
const loading = ref(false)
const error = ref('')
const selectedUser = ref(null)
const showViewModal = ref(false)
const userToDelete = ref(null)
const showDeleteModal = ref(false)

const normalizeUsers = (payload) => {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.data)) return payload.data
  if (Array.isArray(payload?.users)) return payload.users
  if (Array.isArray(payload?.data?.data)) return payload.data.data
  return []
}

const loadUsers = async () => {
  loading.value = true
  error.value = ''

  const token = localStorage.getItem('admin_token')

  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/auth/users`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      error.value = data?.message || data?.error || 'Unable to load users.'
      users.value = []
      return
    }

    users.value = normalizeUsers(data)
    localStorage.setItem('admin_users', JSON.stringify(users.value))
  } catch {
    error.value = 'Unable to connect to the server. Please try again.'
    users.value = []
  } finally {
    loading.value = false
  }
}

const saveUsers = () => {
  localStorage.setItem('admin_users', JSON.stringify(users.value))
}

const fullName = (user) => [user.first_name, user.last_name].filter(Boolean).join(' ')

const goToAdd = () => {
  router.push('/users/add')
}

const viewUser = (user) => {
  selectedUser.value = user
  showViewModal.value = true
}

const editUser = (user) => {
  router.push(`/users/${user.id}/edit`)
}

const addMember = (user) => {
  router.push(`/users/${user.id}/member`)
}

const confirmDelete = (user) => {
  userToDelete.value = user
  showDeleteModal.value = true
}

const deleteUser = () => {
  if (!userToDelete.value) return
  users.value = users.value.filter((u) => u.id !== userToDelete.value.id)
  saveUsers()
  showDeleteModal.value = false
  userToDelete.value = null
}

onMounted(loadUsers)
</script>

<template>
  <CRow>
    <CCol :xs="12">
      <CCard class="mb-4">
        <CCardHeader class="d-flex justify-content-between align-items-center">
          <strong>Users</strong>
          <CButton color="primary" size="sm" @click="goToAdd">
            <CIcon icon="cil-user-follow" class="me-1" /> Add user
          </CButton>
        </CCardHeader>
        <CCardBody>
          <CAlert v-if="error" color="danger" class="mb-3">{{ error }}</CAlert>
          <CTable hover responsive align="middle">
            <CTableHead color="light">
              <CTableRow>
                <CTableHeaderCell scope="col">#</CTableHeaderCell>
                <CTableHeaderCell scope="col">Name</CTableHeaderCell>
                <CTableHeaderCell scope="col">Contact</CTableHeaderCell>
                <CTableHeaderCell scope="col" class="text-center">Action</CTableHeaderCell>
              </CTableRow>
            </CTableHead>
            <CTableBody>
              <CTableRow v-if="loading">
                <CTableDataCell colspan="4" class="text-center text-body-secondary py-4">
                  Loading users...
                </CTableDataCell>
              </CTableRow>
              <CTableRow v-for="(user, index) in users" :key="user.id ?? index">
                <CTableHeaderCell scope="row">{{ index + 1 }}</CTableHeaderCell>
                <CTableDataCell>{{ fullName(user) }}</CTableDataCell>
                <CTableDataCell>
                  <div>{{ user.email }}</div>
                  <div class="small text-body-secondary">{{ user.phone }}</div>
                </CTableDataCell>
                <CTableDataCell class="text-center">
                  <CDropdown>
                    <CDropdownToggle color="secondary" size="sm">Actions</CDropdownToggle>
                    <CDropdownMenu>
                      <CDropdownItem @click="viewUser(user)">View</CDropdownItem>
                      <CDropdownItem @click="editUser(user)">Edit</CDropdownItem>
                      <CDropdownItem @click="addMember(user)">Member</CDropdownItem>
                      <CDropdownItem @click="confirmDelete(user)">Delete</CDropdownItem>
                    </CDropdownMenu>
                  </CDropdown>
                </CTableDataCell>
              </CTableRow>
              <CTableRow v-if="!loading && users.length === 0">
                <CTableDataCell colspan="4" class="text-center text-body-secondary py-4">
                  No users found.
                </CTableDataCell>
              </CTableRow>
            </CTableBody>
          </CTable>
        </CCardBody>
      </CCard>
    </CCol>
  </CRow>

  <CModal :visible="showViewModal" @close="showViewModal = false">
    <CModalHeader>
      <CModalTitle>User Details</CModalTitle>
    </CModalHeader>
    <CModalBody v-if="selectedUser">
      <CRow class="mb-2">
        <CCol :sm="4" class="fw-semibold">Name</CCol>
        <CCol :sm="8">{{ fullName(selectedUser) }}</CCol>
      </CRow>
      <CRow class="mb-2">
        <CCol :sm="4" class="fw-semibold">Email</CCol>
        <CCol :sm="8">{{ selectedUser.email }}</CCol>
      </CRow>
      <CRow class="mb-2">
        <CCol :sm="4" class="fw-semibold">Phone</CCol>
        <CCol :sm="8">{{ selectedUser.phone }}</CCol>
      </CRow>
    </CModalBody>
    <CModalFooter>
      <CButton color="secondary" @click="showViewModal = false">Close</CButton>
    </CModalFooter>
  </CModal>

  <CModal :visible="showDeleteModal" @close="showDeleteModal = false">
    <CModalHeader>
      <CModalTitle>Delete User</CModalTitle>
    </CModalHeader>
    <CModalBody>
      Are you sure you want to delete
      <strong>{{ userToDelete ? fullName(userToDelete) : '' }}</strong>?
    </CModalBody>
    <CModalFooter>
      <CButton color="secondary" variant="outline" @click="showDeleteModal = false">Cancel</CButton>
      <CButton color="danger" @click="deleteUser">Delete</CButton>
    </CModalFooter>
  </CModal>
</template>
