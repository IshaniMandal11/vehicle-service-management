from decimal import Decimal
from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Component, Vehicle, ServiceOrder, ServiceOrderItem


# ──────────────────────────── Model Tests ────────────────────────────

class ComponentModelTest(TestCase):
    def setUp(self):
        self.component = Component.objects.create(
            name='Brake Pad',
            component_type=Component.TYPE_NEW,
            price=Decimal('150.00'),
            description='Front brake pads',
        )

    def test_str_representation(self):
        self.assertIn('Brake Pad', str(self.component))
        self.assertIn('New Part', str(self.component))

    def test_type_display(self):
        self.assertEqual(self.component.get_component_type_display(), 'New Part')

    def test_repair_type_display(self):
        repair = Component.objects.create(
            name='Wheel Alignment', component_type=Component.TYPE_REPAIR, price=Decimal('200.00')
        )
        self.assertEqual(repair.get_component_type_display(), 'Repair Service')


class VehicleModelTest(TestCase):
    def setUp(self):
        self.vehicle = Vehicle.objects.create(
            license_plate='ABC-1234',
            make='Toyota',
            model='Corolla',
            year=2020,
            owner_name='John Doe',
            owner_phone='555-1234',
        )

    def test_str_representation(self):
        s = str(self.vehicle)
        self.assertIn('Toyota', s)
        self.assertIn('Corolla', s)
        self.assertIn('ABC-1234', s)

    def test_unique_license_plate(self):
        from django.db import IntegrityError
        with self.assertRaises(IntegrityError):
            Vehicle.objects.create(
                license_plate='ABC-1234',
                make='Honda', model='Civic', year=2021,
                owner_name='Jane', owner_phone='000',
            )


class ServiceOrderModelTest(TestCase):
    def setUp(self):
        self.vehicle = Vehicle.objects.create(
            license_plate='XYZ-9876', make='Honda', model='Civic',
            year=2019, owner_name='Jane Doe', owner_phone='555-9876',
        )
        self.component = Component.objects.create(
            name='Oil Filter', component_type=Component.TYPE_NEW, price=Decimal('45.00')
        )
        self.order = ServiceOrder.objects.create(
            vehicle=self.vehicle,
            issue_description='Oil change needed',
            labor_cost=Decimal('50.00'),
        )

    def test_default_status_is_pending(self):
        self.assertEqual(self.order.status, ServiceOrder.STATUS_PENDING)

    def test_parts_cost_with_no_items(self):
        self.assertEqual(self.order.parts_cost, Decimal('0.00'))

    def test_parts_cost_with_items(self):
        ServiceOrderItem.objects.create(
            service_order=self.order,
            component=self.component,
            quantity=2,
            price_at_time=Decimal('45.00'),
        )
        self.assertEqual(self.order.parts_cost, Decimal('90.00'))

    def test_total_cost(self):
        ServiceOrderItem.objects.create(
            service_order=self.order,
            component=self.component,
            quantity=1,
            price_at_time=Decimal('45.00'),
        )
        self.assertEqual(self.order.total_cost, Decimal('95.00'))

    def test_item_price_snapshot_on_create(self):
        item = ServiceOrderItem.objects.create(
            service_order=self.order,
            component=self.component,
            quantity=1,
            price_at_time=self.component.price,
        )
        original_price = item.price_at_time
        # Changing component price should not affect existing snapshot
        self.component.price = Decimal('999.00')
        self.component.save()
        item.refresh_from_db()
        self.assertEqual(item.price_at_time, original_price)


# ──────────────────────────── API Tests ──────────────────────────────

class ComponentAPITest(APITestCase):
    def setUp(self):
        self.url_list = reverse('component-list')
        self.valid_data = {
            'name': 'Spark Plug',
            'component_type': 'new',
            'price': '25.00',
            'description': 'Standard spark plug',
        }

    def test_create_component(self):
        response = self.client.post(self.url_list, self.valid_data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Component.objects.count(), 1)
        self.assertEqual(response.data['name'], 'Spark Plug')

    def test_list_components(self):
        Component.objects.create(**{k: v for k, v in self.valid_data.items()
                                    if k not in ['description']},
                                 description='')
        response = self.client.get(self.url_list)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_update_component(self):
        component = Component.objects.create(
            name='Old Name', component_type='new', price=Decimal('10.00')
        )
        url = reverse('component-detail', args=[component.id])
        response = self.client.patch(url, {'name': 'New Name'}, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['name'], 'New Name')

    def test_delete_component(self):
        component = Component.objects.create(
            name='To Delete', component_type='repair', price=Decimal('50.00')
        )
        url = reverse('component-detail', args=[component.id])
        response = self.client.delete(url)
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)


class VehicleAPITest(APITestCase):
    def setUp(self):
        self.url_list = reverse('vehicle-list')
        self.valid_data = {
            'license_plate': 'TEST-001',
            'make': 'Ford',
            'model': 'Focus',
            'year': 2021,
            'owner_name': 'Test User',
            'owner_phone': '000-0000',
        }

    def test_create_vehicle(self):
        response = self.client.post(self.url_list, self.valid_data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_list_vehicles(self):
        Vehicle.objects.create(**self.valid_data)
        response = self.client.get(self.url_list)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_duplicate_license_plate_rejected(self):
        self.client.post(self.url_list, self.valid_data, format='json')
        response = self.client.post(self.url_list, self.valid_data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class ServiceOrderAPITest(APITestCase):
    def setUp(self):
        self.vehicle = Vehicle.objects.create(
            license_plate='ORD-001', make='BMW', model='3 Series',
            year=2022, owner_name='Alice', owner_phone='111-2222',
        )
        self.component = Component.objects.create(
            name='Air Filter', component_type='new', price=Decimal('60.00')
        )
        self.url_list = reverse('serviceorder-list')

    def _create_order(self, labor_cost='80.00'):
        return ServiceOrder.objects.create(
            vehicle=self.vehicle,
            issue_description='Engine noise',
            labor_cost=Decimal(labor_cost),
        )

    def test_create_service_order(self):
        response = self.client.post(self.url_list, {
            'vehicle': self.vehicle.id,
            'issue_description': 'Brakes squeaking',
            'labor_cost': '75.00',
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['status'], 'pending')

    def test_add_item_to_order(self):
        order = self._create_order()
        url = reverse('serviceorder-add-item', args=[order.id])
        response = self.client.post(url, {'component_id': self.component.id, 'quantity': 2}, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['items']), 1)
        self.assertEqual(response.data['items'][0]['quantity'], 2)

    def test_add_duplicate_item_increments_quantity(self):
        order = self._create_order()
        url = reverse('serviceorder-add-item', args=[order.id])
        self.client.post(url, {'component_id': self.component.id, 'quantity': 1}, format='json')
        self.client.post(url, {'component_id': self.component.id, 'quantity': 2}, format='json')
        order.refresh_from_db()
        self.assertEqual(order.items.first().quantity, 3)

    def test_remove_item_from_order(self):
        order = self._create_order()
        item = ServiceOrderItem.objects.create(
            service_order=order, component=self.component,
            quantity=1, price_at_time=self.component.price,
        )
        url = reverse('serviceorder-remove-item', args=[order.id])
        response = self.client.post(url, {'item_id': item.id}, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(order.items.count(), 0)

    def test_pay_order(self):
        order = self._create_order(labor_cost='100.00')
        ServiceOrderItem.objects.create(
            service_order=order, component=self.component,
            quantity=1, price_at_time=self.component.price,
        )
        url = reverse('serviceorder-pay', args=[order.id])
        response = self.client.post(url, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('amount_paid', response.data)
        order.refresh_from_db()
        self.assertEqual(order.status, ServiceOrder.STATUS_PAID)
        self.assertIsNotNone(order.paid_at)

    def test_pay_already_paid_order_fails(self):
        order = self._create_order()
        order.status = ServiceOrder.STATUS_PAID
        order.save()
        url = reverse('serviceorder-pay', args=[order.id])
        response = self.client.post(url, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_modify_paid_order_fails(self):
        order = self._create_order()
        order.status = ServiceOrder.STATUS_PAID
        order.save()
        url = reverse('serviceorder-add-item', args=[order.id])
        response = self.client.post(url, {'component_id': self.component.id, 'quantity': 1}, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_update_status(self):
        order = self._create_order()
        url = reverse('serviceorder-update-status', args=[order.id])
        response = self.client.post(url, {'status': 'in_progress'}, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['status'], 'in_progress')

    def test_total_cost_calculation(self):
        order = self._create_order(labor_cost='50.00')
        ServiceOrderItem.objects.create(
            service_order=order, component=self.component,
            quantity=3, price_at_time=Decimal('60.00'),
        )
        self.assertEqual(order.total_cost, Decimal('230.00'))  # 3*60 + 50
