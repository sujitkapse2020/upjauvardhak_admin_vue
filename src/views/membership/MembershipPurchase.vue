<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { API_BASE_URL } from '@/config/api'
import { decodeId } from '@/utils/idCipher'

const route = useRoute()
const router = useRouter()

const memberId = computed(() => decodeId(route.params.id) || String(route.params.id || ''))
const memberName = computed(() => String(route.query.name || ''))

const packages = ref([])
const loading = ref(false)
const submitting = ref(false)
const error = ref('')
const successMessage = ref('')

const form = ref({
  membership_package_id: '',
  payment_option: '',
})

const errors = ref({
  membership_package_id: '',
  payment_option: '',
  general: '',
})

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

const packageName = (pkg) => pkg?.name || pkg?.package_name || pkg?.title || `Package ${pkg?.id || ''}`
const packagePrice = (pkg) => {
  const value = pkg?.price ?? pkg?.amount ?? pkg?.package_price
  if (value === null || value === undefined || value === '') return '-'
  return `₹ ${value}`
}
const packageDuration = (pkg) => {
  const value = pkg?.duration ?? pkg?.duration_months ?? pkg?.validity ?? pkg?.validity_months
  if (value === null || value === undefined || value === '') return '-'
  return `${value} month(s)`
}

const selectedPackage = computed(() =>
  packages.value.find((pkg) => String(pkg.id) === String(form.value.membership_package_id)),
)

const packageAmount = (pkg) => {
  const value = pkg?.price ?? pkg?.amount ?? pkg?.package_price
  if (value === null || value === undefined || value === '') return ''
  return String(value)
}

const makeIdempotencyKey = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `pay-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

const clearErrors = () => {
  errors.value = { membership_package_id: '', payment_option: '', general: '' }
  successMessage.value = ''
}

const validate = () => {
  clearErrors()
  if (!form.value.membership_package_id) {
    errors.value.membership_package_id = 'Please select a package.'
  }
  if (!form.value.payment_option) {
    errors.value.payment_option = 'Please select a payment option.'
  }
  if (!/^\d+$/.test(String(memberId.value)) || Number(memberId.value) <= 0) {
    errors.value.general = 'Invalid member.'
  }
  return !errors.value.membership_package_id && !errors.value.payment_option && !errors.value.general
}

const handleSubmit = async () => {
  if (!validate()) return
  submitting.value = true
  errors.value.general = ''
  successMessage.value = ''
  const token = localStorage.getItem('admin_token')
  const pkg = selectedPackage.value
  const amount = packageAmount(pkg)

  if (form.value.payment_option === 'offline' && !amount) {
    errors.value.general = 'Selected package amount is missing.'
    submitting.value = false
    return
  }

  try {
    const purchaseResponse = await fetch(`${API_BASE_URL}/api/v1/membership/admin/purchase`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        member_id: Number(memberId.value),
        membership_package_id: Number(form.value.membership_package_id),
        payment_id: '',
      }),
    })
    const purchaseData = await purchaseResponse.json().catch(() => ({}))
    if (!purchaseResponse.ok) {
      if (purchaseData?.errors && typeof purchaseData.errors === 'object') {
        Object.entries(purchaseData.errors).forEach(([key, value]) => {
          if (key in errors.value) {
            errors.value[key] = Array.isArray(value) ? value.join(' ') : String(value)
          }
        })
      }
      errors.value.general =
        purchaseData?.message || purchaseData?.error || 'Unable to purchase membership. Please check the form.'
      return
    }

    if (form.value.payment_option === 'offline') {
      const paymentResponse = await fetch(`${API_BASE_URL}/api/v1/payments`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          member_id: String(memberId.value),
          payment_for: 'membership',
          amount: String(amount),
          status: 'pending',
          payment_method: 'offline',
          payment_mode: 'Cash on delivery',
          idempotency_key: makeIdempotencyKey(),
        }),
      })
      const paymentData = await paymentResponse.json().catch(() => ({}))
      if (!paymentResponse.ok) {
        errors.value.general =
          paymentData?.message || paymentData?.error || 'Membership purchased, but unable to save offline payment.'
        return
      }
    }

    successMessage.value = 'Membership purchased successfully.'
    setTimeout(
      () => router.push({ path: `/members/${route.params.id}/membership`, query: { name: memberName.value } }),
      700,
    )
  } catch {
    errors.value.general = 'Unable to connect to the server. Please try again.'
  } finally {
    submitting.value = false
  }
}

onMounted(loadPackages)
</script>

<template>
  <CRow>
    <CCol :xs="12" :lg="8">
      <CCard class="mb-4">
        <CCardHeader class="d-flex justify-content-between align-items-center gap-2 flex-wrap">
          <div>
            <strong>Purchase Membership</strong>
            <div class="small text-body-secondary">Member: {{ memberName || `#${memberId}` }}</div>
          </div>
          <CButton
            color="secondary"
            variant="outline"
            size="sm"
            @click="router.push({ path: `/members/${route.params.id}/membership`, query: { name: memberName } })"
          >
            Back
          </CButton>
        </CCardHeader>
        <CCardBody>
          <CAlert v-if="error" color="danger" class="mb-3" dismissible @close="error = ''">{{ error }}</CAlert>
          <CAlert v-if="errors.general" color="danger" class="mb-3">{{ errors.general }}</CAlert>
          <CAlert v-if="successMessage" color="success" class="mb-3">{{ successMessage }}</CAlert>

          <div v-if="loading" class="text-body-secondary py-3">Loading packages...</div>

          <CForm v-else novalidate @submit.prevent="handleSubmit">
            <div class="mb-3">
              <div class="fw-semibold mb-2">Select package <span class="text-danger">*</span></div>
              <div v-if="packages.length === 0" class="text-body-secondary">No packages available.</div>
              <CListGroup v-else>
                <CListGroupItem v-for="pkg in packages" :key="pkg.id" class="d-flex align-items-start gap-3">
                  <input
                    class="form-check-input mt-1"
                    type="radio"
                    name="membership_package_id"
                    :id="`pkg-${pkg.id}`"
                    :value="String(pkg.id)"
                    :checked="String(form.membership_package_id) === String(pkg.id)"
                    @change="form.membership_package_id = String(pkg.id); errors.membership_package_id = ''"
                  />
                  <label class="flex-grow-1" :for="`pkg-${pkg.id}`" style="cursor: pointer;">
                    <div class="fw-semibold">{{ packageName(pkg) }}</div>
                    <div class="small text-body-secondary">
                      Price: {{ packagePrice(pkg) }} | Duration: {{ packageDuration(pkg) }}
                    </div>
                  </label>
                </CListGroupItem>
              </CListGroup>
              <div v-if="errors.membership_package_id" class="text-danger small mt-1">
                {{ errors.membership_package_id }}
              </div>
            </div>

            <div class="mb-3">
              <div class="fw-semibold mb-2">Payment option <span class="text-danger">*</span></div>
              <CListGroup>
                <CListGroupItem class="d-flex align-items-start gap-3">
                  <input
                    class="form-check-input mt-1"
                    type="radio"
                    name="payment_option"
                    id="payment-online"
                    value="online"
                    :checked="form.payment_option === 'online'"
                    @change="form.payment_option = 'online'; errors.payment_option = ''"
                  />
                  <label class="flex-grow-1" for="payment-online" style="cursor: pointer;">
                    <div class="fw-semibold">Online</div>
                    <div class="small text-body-secondary">Pay online</div>
                  </label>
                </CListGroupItem>
                <CListGroupItem class="d-flex align-items-start gap-3">
                  <input
                    class="form-check-input mt-1"
                    type="radio"
                    name="payment_option"
                    id="payment-offline"
                    value="offline"
                    :checked="form.payment_option === 'offline'"
                    @change="form.payment_option = 'offline'; errors.payment_option = ''"
                  />
                  <label class="flex-grow-1" for="payment-offline" style="cursor: pointer;">
                    <div class="fw-semibold">Offline</div>
                    <div class="small text-body-secondary">Cash on delivery</div>
                  </label>
                </CListGroupItem>
              </CListGroup>
              <div v-if="errors.payment_option" class="text-danger small mt-1">
                {{ errors.payment_option }}
              </div>
            </div>

            <div class="d-flex gap-2 mt-4">
              <CButton color="primary" type="submit" :disabled="submitting || loading || packages.length === 0">
                {{ submitting ? 'Saving...' : 'Purchase membership' }}
              </CButton>
              <CButton
                color="secondary"
                variant="outline"
                type="button"
                :disabled="submitting"
                @click="router.push({ path: `/members/${route.params.id}/membership`, query: { name: memberName } })"
              >
                Cancel
              </CButton>
            </div>
          </CForm>
        </CCardBody>
      </CCard>
    </CCol>
  </CRow>
</template>
