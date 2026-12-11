---
sidebar_position: 1
---

# Introduction

## Overview

The **V3API** is at the center of our video telematics ecosystem. It connects partners' applications to the platform's capabilities, providing data, events, and `Insights` to support driver safety and fleet management.

Around the API, the solution's modules bring together devices, embedded software, cloud processing, and visualization interfaces.

## Modular Architecture

![V3API at the center of the V3 ecosystem, connected to devices, firmware, cloud, and visualization interfaces](/img/docs/solucao-v3/solucao-v3-api.svg)

The components that complement the API are:

- **V3HW**: Responsible for acquiring the equipment required for data capture. This equipment can be purchased directly from V3, through direct contact with manufacturers, or via strategic partnerships.

- **V3CORE**: Components that connect devices and process the information made available through the API:
  - **V3FW**: V3 embedded software that enhances compatible devices. Approved devices with third-party firmware can also be integrated without it.
  - **V3CLOUD**: Cloud infrastructure that communicates with devices, processes and stores their data, and supports the API's services.

- **V3VIEW**: Interfaces for customers who want to access the solution's capabilities through a ready-to-use platform. Customers can use the API, the interfaces, or both, according to their needs:
  - **V3WEB**: White-label web platform for customers who want to view and manage information without developing their own interface. Its appearance can be customized to match your company's or your clients' visual identity.
  - **V3APP**: Application for Android and iOS devices that offers the same features available on the desktop web platform.
  - **Fleet Tools**: Back-office application for device setup and management, including provisioning and diagnostics.
