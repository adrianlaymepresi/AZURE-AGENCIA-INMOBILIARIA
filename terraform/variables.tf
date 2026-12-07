variable "resource_group_name" {
  type = string
  nullable = false
}

variable "location" {
  type = string
  nullable = false
}

variable "vm_name" {
  type = string
  nullable = false
}

variable "vm_size" {
  type = string
  nullable = false
}

variable "admin_username" {
  type = string
  nullable = false
}

variable "os_disk_size_gb" {
  type = number
  nullable = false
}

variable "os_disk_type" {
  type = string
  nullable = false
}

variable "image_publisher" {
  type = string
  nullable = false
}

variable "image_offer" {
  type = string
  nullable = false
}

variable "image_sku" {
  type = string
  nullable = false
}

variable "image_version" {
  type = string
  nullable = false
}

variable "ssh_public_key" {
  type = string
  nullable = false
}

variable "dns_label_publica" {
  type = string
  nullable = false
}

variable "dns_label_admin" {
  type = string
  nullable = false
}

variable "vnet_name" {
  type = string
  nullable = false
}

variable "vnet_cidr" {
  type = string
  nullable = false
}

variable "subnet_name" {
  type = string
  nullable = false
}

variable "subnet_cidr" {
  type = string
  nullable = false
}

variable "nsg_name" {
  type = string
  nullable = false
}
