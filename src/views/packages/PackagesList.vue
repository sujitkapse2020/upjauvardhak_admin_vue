<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import { API_BASE_URL } from '@/config/api'

const router = useRouter()

const packages = ref([])
const loading = ref(false)
const error = ref('')
const notice = ref('')
const packageToDelete = ref(null)
const showDeleteModal = ref(false)
const deleting = ref(false)

const normalizePackages = (payload) => {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.data)) return payload.data
  if (Array.isArray(payload?.packages)) return payload.packages
  if (Array.isArray(payload?.data?.data)) return payload.data.data
  return []
}

const loadPackages = async () => {
  loading.value = true
  error.value = ''

  const token = localStorage.getItem('admin_token')

  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/membership/packages`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      error.value = data?.message || data?.error || 'Unable to load packages.'
      packages.value = []
      return
    }

    packages.value = normalizePackages(data)
  } catch {
    error.value = 'Unable to connect to the server. Please try again.'
    packages.value = []
  } finally {
    loading.value = false
  }
}

const packageName = (pkg) => pkg?.name || pkg?.package_name || pkg?.title || `Package ${pkg?.id || ''}`.trim()

const packagePrice = (pkg) => {
  const value = pkg?.price ?? pkg?.amount ?? pkg?.package_price
  if (value === null || value === undefined || value === '') return '-'
  return value
}

const packageDuration = (pkg) => {
  const value = pkg?.duration ?? pkg?.duration_days ?? pkg?.validity ?? pkg?.validity_days
  if (value === null || value === undefined || value === '') return '-'
  const unit = pkg?.duration_unit || (pkg?.duration_days || pkg?.validity_days ? 'days' : '')
  return unit ? `${value} ${unit}` : value
}

const statusColor = (status) => {
  const normalized = String(status ?? '').toLowerCase()
  if (normalized === 'active' || normalized === '1' || normalized === 'true') return 'success'
  if (normalized === 'inactive' || normalized === '0' || normalized === 'false') return 'danger'
  return 'warning'
}

const statusLabel = (pkg) => {
  const status = pkg?.status ?? pkg?.is_active
  if (status === 1 || status === true || String(status).toLowerCase() === 'active') return 'Active'
  if (status === 0 || status === false || String(status).toLowerCase() === 'inactive') return 'Inactive'
  return status || '-'
}

const viewPackage = (pkg) => {
  if (!pkg?.id) return
  router.push(`/packages/${pkg.id}`)
}

const editPackage = (pkg) => {
  if (!pkg?.id) return
  router.push(`/packages/${pkg.id}/edit`)
}

const confirmDelete = (pkg) => {
  packageToDelete.value = pkg
  showDeleteModal.value = true
}

const deletePackage = async () => {
  if (!packageToDelete.value?.id) return

  deleting.value = true
  error.value = ''
  notice.value = ''
  const token = localStorage.getItem('admin_token')

  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/membership/packages/${packageToDelete.value.id}`, {
      method: 'DELETE',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({}),
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      error.value = data?.message || data?.error || 'Unable to delete package.'
      return
    }

    packages.value = packages.value.filter((pkg) => pkg.id !== packageToDelete.value.id)
    notice.value = 'Package deleted successfully.'
  } catch {
    error.value = 'Unable to connect to the server. Please try again.'
  } finally {
    deleting.value = false
    showDeleteModal.value = false
    packageToDelete.value = null
  }
}

const addPackage = () => {
  router.push('/packages/add')
}

onMounted(loadPackages)
</script>

<template>
  <CRow>
    <CCol :xs="12">
      <CCard class="mb-4">
        <CCardHeader class="d-flex justify-content-between align-items-center">
          <strong>Membership Packages</strong>
          <CButton color="primary" size="sm" @click="addPackage">Add Package</CButton>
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
                <CTableHeaderCell scope="col">Package Name</CTableHeaderCell>
                <CTableHeaderCell scope="col">Price</CTableHeaderCell>
                <CTableHeaderCell scope="col">Duration(months)</CTableHeaderCell>
                <CTableHeaderCell scope="col">Status</CTableHeaderCell>
                <CTableHeaderCell scope="col" class="text-center">Action</CTableHeaderCell>
              </CTableRow>
            </CTableHead>
            <CTableBody>
              <CTableRow v-if="loading">
                <CTableDataCell colspan="6" class="text-center text-body-secondary py-4">
                  Loading packages...
                </CTableDataCell>
              </CTableRow>
              <CTableRow v-for="(pkg, index) in packages" :key="pkg.id ?? index">
                <CTableHeaderCell scope="row">{{ index + 1 }}</CTableHeaderCell>
                <CTableDataCell>{{ packageName(pkg) }}</CTableDataCell>
                <CTableDataCell>₹ {{ packagePrice(pkg) }}</CTableDataCell>
                <CTableDataCell>{{ packageDuration(pkg) }}</CTableDataCell>
                <CTableDataCell>
                  <CBadge :color="statusColor(pkg.status ?? pkg.is_active)">
                    {{ statusLabel(pkg) }}
                  </CBadge>
                </CTableDataCell>
                <CTableDataCell class="text-center">
                  <CDropdown>
                    <CDropdownToggle color="secondary" size="sm">Actions</CDropdownToggle>
                    <CDropdownMenu>
                      <CDropdownItem @click="viewPackage(pkg)">View</CDropdownItem>
                      <CDropdownItem @click="editPackage(pkg)">Edit</CDropdownItem>
                      <CDropdownItem @click="confirmDelete(pkg)">Delete</CDropdownItem>
                    </CDropdownMenu>
                  </CDropdown>
                </CTableDataCell>
              </CTableRow>
              <CTableRow v-if="!loading && packages.length === 0">
                <CTableDataCell colspan="6" class="text-center text-body-secondary py-4">
                  No packages found.
                </CTableDataCell>
              </CTableRow>
            </CTableBody>
          </CTable>
        </CCardBody>
      </CCard>
    </CCol>
  </CRow>

  <CModal :visible="showDeleteModal" @close="showDeleteModal = false">
    <CModalHeader>
      <CModalTitle>Delete Package</CModalTitle>
    </CModalHeader>
    <CModalBody>
      <p class="mb-2">
        Are you sure you want to delete
        <strong>{{ packageToDelete ? packageName(packageToDelete) : '' }}</strong>?
      </p>
      <p class="text-body-secondary mb-0 small">This action cannot be undone.</p>
    </CModalBody>
    <CModalFooter>
      <CButton color="secondary" variant="outline" :disabled="deleting" @click="showDeleteModal = false">Cancel</CButton>
      <CButton color="danger" :disabled="deleting" @click="deletePackage">
        {{ deleting ? 'Deleting...' : 'Delete' }}
      </CButton>
    </CModalFooter>
  </CModal>
</template>
