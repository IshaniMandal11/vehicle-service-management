from decimal import Decimal
from django.db import models
from django.utils import timezone


class Component(models.Model):
    TYPE_NEW = 'new'
    TYPE_REPAIR = 'repair'
    TYPE_CHOICES = [
        (TYPE_NEW, 'New Part'),
        (TYPE_REPAIR, 'Repair Service'),
    ]

    name = models.CharField(max_length=200)
    component_type = models.CharField(max_length=10, choices=TYPE_CHOICES)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    description = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} ({self.get_component_type_display()})"


class Vehicle(models.Model):
    license_plate = models.CharField(max_length=20, unique=True)
    make = models.CharField(max_length=100)
    model = models.CharField(max_length=100)
    year = models.PositiveIntegerField()
    owner_name = models.CharField(max_length=200)
    owner_phone = models.CharField(max_length=20)
    owner_email = models.EmailField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.year} {self.make} {self.model} ({self.license_plate})"


class ServiceOrder(models.Model):
    STATUS_PENDING = 'pending'
    STATUS_IN_PROGRESS = 'in_progress'
    STATUS_COMPLETED = 'completed'
    STATUS_PAID = 'paid'
    STATUS_CHOICES = [
        (STATUS_PENDING, 'Pending'),
        (STATUS_IN_PROGRESS, 'In Progress'),
        (STATUS_COMPLETED, 'Completed'),
        (STATUS_PAID, 'Paid'),
    ]

    vehicle = models.ForeignKey(Vehicle, on_delete=models.CASCADE, related_name='service_orders')
    issue_description = models.TextField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_PENDING)
    labor_cost = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    notes = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    paid_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    @property
    def parts_cost(self):
        return sum(
            (item.subtotal for item in self.items.all()),
            Decimal('0.00')
        )

    @property
    def total_cost(self):
        return self.parts_cost + self.labor_cost

    def __str__(self):
        return f"Order #{self.id} — {self.vehicle} ({self.get_status_display()})"


class ServiceOrderItem(models.Model):
    service_order = models.ForeignKey(ServiceOrder, on_delete=models.CASCADE, related_name='items')
    component = models.ForeignKey(Component, on_delete=models.PROTECT, related_name='order_items')
    quantity = models.PositiveIntegerField(default=1)
    # Snapshot of price at time of adding — preserves price history
    price_at_time = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        ordering = ['id']

    @property
    def subtotal(self):
        return self.quantity * self.price_at_time

    def save(self, *args, **kwargs):
        if not self.pk:
            self.price_at_time = self.component.price
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.component.name} x{self.quantity} @ {self.price_at_time}"
