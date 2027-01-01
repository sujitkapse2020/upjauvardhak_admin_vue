<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import { API_BASE_URL } from '@/config/api'
import { encodeId } from '@/utils/idCipher'

const router = useRouter()

const members = ref([])
const loading = ref(false)
const error = ref('')
const notice = ref('')
const selectedMember = ref(null)
const showViewModal = ref(false)
const memberToDelete = ref(null)
const showDeleteModal = ref(false)

const normalizeMembers = (payload) => {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.data)) return payload.data
  if (Array.isArray(payload?.members)) return payload.members
  if (Array.isArray(payload?.data?.data)) return payload.data.data
  return []
}

const loadMembers = async () => {
  loading.value = true
  error.value = ''

  const token = localStorage.getItem('admin_token')

  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/member`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      error.value = data?.message || data?.error || 'Unable to load members.'
      members.value = []
      return
    }

    members.value = normalizeMembers(data)
  } catch {
    error.value = 'Unable to connect to the server. Please try again.'
    members.value = []
  } finally {
    loading.value = false
  }
}

const memberName = (member) => {
  const nestedUser = member?.user || member?.profile || {}
  const name =
    member?.user_name ||
    nestedUser?.user_name ||
    nestedUser?.name ||
    nestedUser?.full_name ||
    [nestedUser?.first_name, nestedUser?.last_name].filter(Boolean).join(' ')

  return name || `Member ${member?.member_code || member?.id || ''}`.trim()
}

const statusColor = (status) => {
  const normalized = String(status || '').toLowerCase()
  if (normalized === 'active' || normalized === 'approved') return 'success'
  if (normalized === 'inactive' || normalized === 'rejected') return 'danger'
  return 'warning'
}

const viewMember = (member) => {
  selectedMember.value = member
  showViewModal.value = true
}

const editMember = (member) => {
  const userId = member?.user_id || member?.user?.id
  if (userId) {
    router.push(`/users/${userId}/member`)
    return
  }
  notice.value = 'This member record does not contain a linked user ID for editing.'
}

const confirmDelete = (member) => {
  memberToDelete.value = member
  showDeleteModal.value = true
}

const deleteMember = async () => {
  if (!memberToDelete.value) return

  const token = localStorage.getItem('admin_token')

  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/member/${memberToDelete.value.id}`, {
      method: 'DELETE',
      headers: {
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })

    if (!response.ok) {
      const data = await response.json().catch(() => ({}))
      error.value = data?.message || data?.error || 'Unable to delete member.'
      showDeleteModal.value = false
      return
    }

    members.value = members.value.filter((member) => member.id !== memberToDelete.value.id)
    notice.value = 'Member deleted successfully.'
  } catch {
    error.value = 'Unable to connect to the server. Please try again.'
  } finally {
    showDeleteModal.value = false
    memberToDelete.value = null
  }
}

const showActionNotice = (action) => {
  notice.value = `${action} action selected.`
}

const openMembership = (member) => {
  if (!member?.id) {
    notice.value = 'This member record does not contain an ID.'
    return
  }
  router.push({
    path: `/members/${encodeId(member.id)}/membership`,
    query: { name: memberName(member) },
  })
}

onMounted(loadMembers)
</script>

<template>
  <CRow>
    <CCol :xs="12">
      <CCard class="mb-4">
        <CCardHeader>
          <strong>Members</strong>
        </CCardHeader>
        <CCardBody>
          <CAlert v-if="error" color="danger" class="mb-3" dismissible @close="error = ''">
            {{ error }}
          </CAlert>
          <CAlert v-if="notice" color="info" class="mb-3" dismissible @close="notice = ''">
            {{ notice }}
          </CAlert>

          <CTable hover responsive align="middle">
            <CTableHead color="light">
              <CTableRow>
                <CTableHeaderCell scope="col">#</CTableHeaderCell>
                <CTableHeaderCell scope="col">Member Name</CTableHeaderCell>
                <CTableHeaderCell scope="col">Member Code</CTableHeaderCell>
                <CTableHeaderCell scope="col">Status</CTableHeaderCell>
                <CTableHeaderCell scope="col" class="text-center">Action</CTableHeaderCell>
              </CTableRow>
            </CTableHead>
            <CTableBody>
              <CTableRow v-if="loading">
                <CTableDataCell colspan="5" class="text-center text-body-secondary py-4">
                  Loading members...
                </CTableDataCell>
              </CTableRow>
              <CTableRow v-for="(member, index) in members" :key="member.id ?? index">
                <CTableHeaderCell scope="row">{{ index + 1 }}</CTableHeaderCell>
                <CTableDataCell>{{ memberName(member) }}</CTableDataCell>
                <CTableDataCell>{{ member.member_code || '-' }}</CTableDataCell>
                <CTableDataCell>
                  <CBadge :color="statusColor(member.status)">
                    {{ member.status || '-' }}
                  </CBadge>
                </CTableDataCell>
                <CTableDataCell class="text-center">
                  <CDropdown>
                    <CDropdownToggle color="secondary" size="sm">Actions</CDropdownToggle>
                    <CDropdownMenu>
                      <CDropdownItem @click="viewMember(member)">View</CDropdownItem>
                      <CDropdownItem @click="editMember(member)">Edit</CDropdownItem>
                      <CDropdownItem @click="confirmDelete(member)">Delete</CDropdownItem>
                      <CDropdownItem @click="openMembership(member)">Membership</CDropdownItem>
                      <CDropdownItem @click="showActionNotice('Payments')">Payments</CDropdownItem>
                    </CDropdownMenu>
                  </CDropdown>
                </CTableDataCell>
              </CTableRow>
              <CTableRow v-if="!loading && members.length === 0">
                <CTableDataCell colspan="5" class="text-center text-body-secondary py-4">
                  No members found.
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
      <CModalTitle>Member Details</CModalTitle>
    </CModalHeader>
    <CModalBody v-if="selectedMember">
      <CRow class="mb-2">
        <CCol :sm="4" class="fw-semibold">Name</CCol>
        <CCol :sm="8">{{ memberName(selectedMember) }}</CCol>
      </CRow>
      <CRow class="mb-2">
        <CCol :sm="4" class="fw-semibold">Member Code</CCol>
        <CCol :sm="8">{{ selectedMember.member_code || '-' }}</CCol>
      </CRow>
      <CRow class="mb-2">
        <CCol :sm="4" class="fw-semibold">Status</CCol>
        <CCol :sm="8">{{ selectedMember.status || '-' }}</CCol>
      </CRow>
      <CRow v-if="selectedMember.date_of_birth" class="mb-2">
        <CCol :sm="4" class="fw-semibold">Date of Birth</CCol>
        <CCol :sm="8">{{ selectedMember.date_of_birth }}</CCol>
      </CRow>
      <CRow v-if="selectedMember.gender" class="mb-2">
        <CCol :sm="4" class="fw-semibold">Gender</CCol>
        <CCol :sm="8">{{ selectedMember.gender }}</CCol>
      </CRow>
    </CModalBody>
    <CModalFooter>
      <CButton color="secondary" @click="showViewModal = false">Close</CButton>
    </CModalFooter>
  </CModal>

  <CModal :visible="showDeleteModal" @close="showDeleteModal = false">
    <CModalHeader>
      <CModalTitle>Delete Member</CModalTitle>
    </CModalHeader>
    <CModalBody>
      Are you sure you want to delete
      <strong>{{ memberToDelete ? memberName(memberToDelete) : '' }}</strong>?
    </CModalBody>
    <CModalFooter>
      <CButton color="secondary" variant="outline" @click="showDeleteModal = false">Cancel</CButton>
      <CButton color="danger" @click="deleteMember">Delete</CButton>
    </CModalFooter>
  </CModal>
</template>
