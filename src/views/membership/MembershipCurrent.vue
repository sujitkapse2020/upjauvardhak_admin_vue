<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { API_BASE_URL } from '@/config/api'
import { decodeId } from '@/utils/idCipher'

const route = useRoute()
const router = useRouter()

const memberId = computed(() => decodeId(route.params.id) || String(route.params.id || ''))
const memberName = computed(() => String(route.query.name || ''))
const membership = ref(null)
const loading = ref(false)
const error = ref('')
const notice = ref('')

const normalizeMembership = (payload) => {
  if (!payload) return null
  const root = payload.data ?? payload
  if (!root || typeof root !== 'object' || Array.isArray(root)) return null
  const nested =
    root.current_membership ||
    root.membership ||
    root.active_membership ||
    (root.data && !Array.isArray(root.data) ? root.data : null)
  const candidate = nested && typeof nested === 'object' ? nested : root
  const hasData = [
    'package_name',
    'name',
    'status',
    'price',
    'amount',
    'duration',
    'active_date',
    'start_date',
    'expires_at',
    'expire_date',
    'is_commission_qualified',
  ].some((key) => candidate[key] !== undefined && candidate[key] !== null)
  return hasData ? candidate : null
}

const loadMembership = async () => {
  loading.value = true
  error.value = ''
  const token = localStorage.getItem('admin_token')

  if (!/^\d+$/.test(String(memberId.value)) || Number(memberId.value) <= 0) {
    error.value = 'Invalid member.'
    loading.value = false
    return
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/membership/admin/members/${memberId.value}/current`,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      },
    )

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      error.value = data?.message || data?.error || 'Unable to load membership.'
      membership.value = null
      return
    }

    membership.value = normalizeMembership(data)
  } catch {
    error.value = 'Unable to connect to the server. Please try again.'
    membership.value = null
  } finally {
    loading.value = false
  }
}

const formatDate = (value) => {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const hasTime = /T|\d{2}:\d{2}/.test(String(value))
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    ...(hasTime ? { timeStyle: 'short' } : {}),
  }).format(date)
}

const packageName = (item) =>
  item?.package_name || item?.package?.name || item?.name || item?.title || '-'

const price = (item) => {
  const value = item?.price ?? item?.amount ?? item?.package?.price
  if (value === null || value === undefined || value === '') return '-'
  return `₹ ${value}`
}

const duration = (item) => {
  const value = item?.duration ?? item?.duration_months ?? item?.validity ?? item?.package?.duration
  if (value === null || value === undefined || value === '') return '-'
  const unit = item?.duration_unit || 'months'
  return `${value} ${unit}`
}

const activeDate = (item) =>
  formatDate(item?.active_date || item?.activated_at || item?.start_date || item?.purchased_at)

const expireDate = (item) =>
  formatDate(item?.expire_date || item?.expires_at || item?.end_date || item?.expiry_date)

const statusLabel = (item) => {
  const status = item?.status ?? item?.is_active
  if (status === 1 || status === true || String(status).toLowerCase() === 'active') return 'Active'
  if (status === 0 || status === false || String(status).toLowerCase() === 'inactive') return 'Inactive'
  if (status === null || status === undefined || status === '') return '-'
  return String(status)
}

const statusColor = (item) => {
  const normalized = statusLabel(item).toLowerCase()
  if (normalized === 'active') return 'success'
  if (normalized === 'inactive' || normalized === 'expired') return 'danger'
  if (normalized === 'pending') return 'warning'
  return 'secondary'
}

const commissionQualified = (item) => {
  const value = item?.commission_qualified ?? item?.is_commission_qualified ?? item?.qualified_for_commission
  if (value === true || value === 1 || String(value).toLowerCase() === 'yes') return 'Yes'
  if (value === false || value === 0 || String(value).toLowerCase() === 'no') return 'No'
  if (value === null || value === undefined || value === '') return '-'
  return String(value)
}

const purchaseMembership = () => {
  router.push({
    path: `/members/${route.params.id}/membership/purchase`,
    query: { name: memberName.value },
  })
}

const viewMembership = () => {
  if (!membership.value) return
  notice.value = `Current membership: ${packageName(membership.value)}`
}

const viewHistory = () => {
  notice.value = 'Membership history is not configured yet.'
}

onMounted(loadMembership)
</script>

<template>
  <CRow>
    <CCol :xs="12">
      <CCard class="mb-4">
        <CCardHeader class="d-flex justify-content-between align-items-center gap-2 flex-wrap">
          <div>
            <strong>Membership</strong>
            <div class="small text-body-secondary">
              Member: {{ memberName || `#${memberId}` }}
            </div>
          </div>
          <div class="d-flex gap-2">
            <CButton color="secondary" variant="outline" size="sm" @click="router.push('/members')">
              Back
            </CButton>
            <CButton color="primary" size="sm" @click="purchaseMembership">
              Purchase Membership
            </CButton>
          </div>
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
                <CTableHeaderCell scope="col">Package Name</CTableHeaderCell>
                <CTableHeaderCell scope="col">Status</CTableHeaderCell>
                <CTableHeaderCell scope="col">Price</CTableHeaderCell>
                <CTableHeaderCell scope="col">Duration</CTableHeaderCell>
                <CTableHeaderCell scope="col">Commission Qualified</CTableHeaderCell>
                <CTableHeaderCell scope="col" class="text-center">Action</CTableHeaderCell>
              </CTableRow>
            </CTableHead>
            <CTableBody>
              <CTableRow v-if="loading">
                <CTableDataCell colspan="6" class="text-center text-body-secondary py-4">
                  Loading membership...
                </CTableDataCell>
              </CTableRow>
              <CTableRow v-else-if="membership">
                <CTableDataCell>{{ packageName(membership) }}</CTableDataCell>
                <CTableDataCell>
                  <CBadge :color="statusColor(membership)">{{ statusLabel(membership) }}</CBadge>
                </CTableDataCell>
                <CTableDataCell>{{ price(membership) }}</CTableDataCell>
                <CTableDataCell>
                  <div>{{ duration(membership) }}</div>
                  <div class="small text-body-secondary">
                    {{ activeDate(membership) }} - {{ expireDate(membership) }}
                  </div>
                </CTableDataCell>
                <CTableDataCell>{{ commissionQualified(membership) }}</CTableDataCell>
                <CTableDataCell class="text-center">
                  <CDropdown>
                    <CDropdownToggle color="secondary" size="sm">Actions</CDropdownToggle>
                    <CDropdownMenu>
                      <CDropdownItem @click="viewMembership">View</CDropdownItem>
                      <CDropdownItem @click="viewHistory">History</CDropdownItem>
                    </CDropdownMenu>
                  </CDropdown>
                </CTableDataCell>
              </CTableRow>
              <CTableRow v-else>
                <CTableDataCell colspan="6" class="text-center text-body-secondary py-4">
                  No current membership found.
                </CTableDataCell>
              </CTableRow>
            </CTableBody>
          </CTable>
        </CCardBody>
      </CCard>
    </CCol>
  </CRow>
</template>
