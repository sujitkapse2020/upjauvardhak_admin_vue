<script setup>
import { onMounted, ref } from 'vue'

import { API_BASE_URL } from '@/config/api'

const payments = ref([])
const loading = ref(false)
const error = ref('')
const notice = ref('')
const selectedPayment = ref(null)
const showViewModal = ref(false)
const detailsLoading = ref(false)
const detailsError = ref('')
const paymentToApprove = ref(null)
const showApproveModal = ref(false)
const approving = ref(false)

const normalizePayments = (payload) => {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.data)) return payload.data
  if (Array.isArray(payload?.payments)) return payload.payments
  if (Array.isArray(payload?.data?.data)) return payload.data.data
  return []
}

const normalizePayment = (payload) => {
  if (!payload) return null
  if (payload.data && !Array.isArray(payload.data)) return payload.data
  if (payload.payment && !Array.isArray(payload.payment)) return payload.payment
  if (payload.id || payload.member_id || payload.amount || payload.status) return payload
  return null
}

const loadPayments = async () => {
  loading.value = true
  error.value = ''
  const token = localStorage.getItem('admin_token')

  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/payments/pending`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      error.value = data?.message || data?.error || 'Unable to load pending payments.'
      payments.value = []
      return
    }
    payments.value = normalizePayments(data)
  } catch {
    error.value = 'Unable to connect to the server. Please try again.'
    payments.value = []
  } finally {
    loading.value = false
  }
}

const memberName = (item) => {
  const member = item?.member || item?.user || item?.member_detail || {}
  const name =
    item?.member_name ||
    item?.user_name ||
    member?.name ||
    member?.full_name ||
    [member?.first_name, member?.last_name].filter(Boolean).join(' ')
  return name || `Member ${item?.member_id || '-'}`.trim()
}

const packageName = (item) =>
  item?.package_name ||
  item?.membership_package?.name ||
  item?.package?.name ||
  item?.membership_package_name ||
  '-'

const price = (item) => {
  const value = item?.amount ?? item?.price ?? item?.package_amount
  if (value === null || value === undefined || value === '') return '-'
  return `₹ ${value}`
}

const statusLabel = (item) => {
  const status = item?.status
  if (!status) return 'Pending'
  return String(status)
}

const statusColor = (item) => {
  const normalized = statusLabel(item).toLowerCase()
  if (normalized === 'approved' || normalized === 'paid' || normalized === 'success') return 'success'
  if (normalized === 'rejected' || normalized === 'failed') return 'danger'
  if (normalized === 'pending') return 'warning'
  return 'secondary'
}

const formatDateTime = (value) => {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const hasTime = /T|\d{2}:\d{2}/.test(String(value))
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    ...(hasTime ? { timeStyle: 'short' } : {}),
  }).format(date)
}

const viewPayment = async (item) => {
  selectedPayment.value = item
  showViewModal.value = true
  detailsError.value = ''
  detailsLoading.value = false

  if (!item?.id) return

  detailsLoading.value = true
  const token = localStorage.getItem('admin_token')

  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/payments/${item.id}`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      detailsError.value = data?.message || data?.error || 'Unable to load payment details.'
      return
    }
    const detail = normalizePayment(data)
    if (detail) selectedPayment.value = { ...item, ...detail }
  } catch {
    detailsError.value = 'Unable to connect to the server. Please try again.'
  } finally {
    detailsLoading.value = false
  }
}

const confirmApprove = (item) => {
  paymentToApprove.value = item
  showApproveModal.value = true
}

const approvePayment = async () => {
  const item = paymentToApprove.value
  if (!item?.id) return

  approving.value = true
  error.value = ''
  const token = localStorage.getItem('admin_token')
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/payments/${item.id}/approve`, {
      method: 'PATCH',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({}),
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      error.value = data?.message || data?.error || 'Unable to approve payment.'
      return
    }
    notice.value = 'Payment approved successfully.'
    payments.value = payments.value.filter((p) => p.id !== item.id)
    showApproveModal.value = false
    paymentToApprove.value = null
  } catch {
    error.value = 'Unable to connect to the server. Please try again.'
  } finally {
    approving.value = false
  }
}

onMounted(loadPayments)
</script>

<template>
  <CRow>
    <CCol :xs="12">
      <CCard class="mb-4">
        <CCardHeader class="d-flex justify-content-between align-items-center">
          <strong>Pending Payments</strong>
        </CCardHeader>
        <CCardBody>
          <CAlert v-if="error" color="danger" class="mb-3" dismissible @close="error = ''">{{ error }}</CAlert>
          <CAlert v-if="notice" color="info" class="mb-3" dismissible @close="notice = ''">{{ notice }}</CAlert>

          <CTable hover responsive align="middle">
            <CTableHead color="light">
              <CTableRow>
                <CTableHeaderCell scope="col">#</CTableHeaderCell>
                <CTableHeaderCell scope="col">Member Name</CTableHeaderCell>
                <CTableHeaderCell scope="col">Package Name</CTableHeaderCell>
                <CTableHeaderCell scope="col">Price</CTableHeaderCell>
                <CTableHeaderCell scope="col">Status</CTableHeaderCell>
                <CTableHeaderCell scope="col" class="text-center">Action</CTableHeaderCell>
              </CTableRow>
            </CTableHead>
            <CTableBody>
              <CTableRow v-if="loading">
                <CTableDataCell colspan="6" class="text-center text-body-secondary py-4">
                  Loading pending payments...
                </CTableDataCell>
              </CTableRow>
              <CTableRow v-for="(item, index) in payments" :key="item.id ?? index">
                <CTableHeaderCell scope="row">{{ index + 1 }}</CTableHeaderCell>
                <CTableDataCell>{{ memberName(item) }}</CTableDataCell>
                <CTableDataCell>{{ packageName(item) }}</CTableDataCell>
                <CTableDataCell>{{ price(item) }}</CTableDataCell>
                <CTableDataCell>
                  <CBadge :color="statusColor(item)">{{ statusLabel(item) }}</CBadge>
                </CTableDataCell>
                <CTableDataCell class="text-center">
                  <CDropdown>
                    <CDropdownToggle color="secondary" size="sm">Actions</CDropdownToggle>
                    <CDropdownMenu>
                      <CDropdownItem @click="viewPayment(item)">View</CDropdownItem>
                      <CDropdownItem @click="confirmApprove(item)">Approve</CDropdownItem>
                    </CDropdownMenu>
                  </CDropdown>
                </CTableDataCell>
              </CTableRow>
              <CTableRow v-if="!loading && payments.length === 0">
                <CTableDataCell colspan="6" class="text-center text-body-secondary py-4">
                  No pending payments found.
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
      <CModalTitle>Payment Details</CModalTitle>
    </CModalHeader>
    <CModalBody>
      <CAlert v-if="detailsError" color="danger" class="mb-3">{{ detailsError }}</CAlert>
      <div v-if="detailsLoading" class="text-body-secondary py-2">Loading payment details...</div>
      <template v-else-if="selectedPayment">
        <CRow class="mb-2">
          <CCol :sm="4" class="fw-semibold">Member</CCol>
          <CCol :sm="8">{{ memberName(selectedPayment) }}</CCol>
        </CRow>
        <CRow class="mb-2">
          <CCol :sm="4" class="fw-semibold">Package</CCol>
          <CCol :sm="8">{{ packageName(selectedPayment) }}</CCol>
        </CRow>
        <CRow class="mb-2">
          <CCol :sm="4" class="fw-semibold">Amount</CCol>
          <CCol :sm="8">{{ price(selectedPayment) }}</CCol>
        </CRow>
        <CRow class="mb-2">
          <CCol :sm="4" class="fw-semibold">Status</CCol>
          <CCol :sm="8">{{ statusLabel(selectedPayment) }}</CCol>
        </CRow>
        <CRow v-if="selectedPayment.payment_method" class="mb-2">
          <CCol :sm="4" class="fw-semibold">Method</CCol>
          <CCol :sm="8">{{ selectedPayment.payment_method }}</CCol>
        </CRow>
        <CRow v-if="selectedPayment.payment_mode" class="mb-2">
          <CCol :sm="4" class="fw-semibold">Mode</CCol>
          <CCol :sm="8">{{ selectedPayment.payment_mode }}</CCol>
        </CRow>
        <CRow v-if="selectedPayment.payment_for" class="mb-2">
          <CCol :sm="4" class="fw-semibold">Payment For</CCol>
          <CCol :sm="8">{{ selectedPayment.payment_for }}</CCol>
        </CRow>
        <CRow v-if="selectedPayment.created_at" class="mb-2">
          <CCol :sm="4" class="fw-semibold">Created At</CCol>
          <CCol :sm="8">{{ formatDateTime(selectedPayment.created_at) }}</CCol>
        </CRow>
      </template>
    </CModalBody>
    <CModalFooter>
      <CButton color="secondary" @click="showViewModal = false">Close</CButton>
    </CModalFooter>
  </CModal>

  <CModal :visible="showApproveModal" @close="showApproveModal = false">
    <CModalHeader>
      <CModalTitle>Approve Payment</CModalTitle>
    </CModalHeader>
    <CModalBody>
      <p class="mb-2">
        Are you sure you want to approve this payment for
        <strong>{{ paymentToApprove ? memberName(paymentToApprove) : '' }}</strong>?
      </p>
      <p class="text-body-secondary mb-0 small">This will mark the payment as approved.</p>
    </CModalBody>
    <CModalFooter>
      <CButton color="secondary" variant="outline" :disabled="approving" @click="showApproveModal = false">Cancel</CButton>
      <CButton color="success" :disabled="approving" @click="approvePayment">
        {{ approving ? 'Approving...' : 'Approve' }}
      </CButton>
    </CModalFooter>
  </CModal>
</template>
