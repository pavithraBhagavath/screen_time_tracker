# PRODUCT REQUIREMENTS DOCUMENT (PRD)
## Personal Screen Time Controller – Android Application

**Version:** 1.0  
**Status:** Initial Draft  
**Platform:** Android  
**Deployment:** Direct APK Installation  
**Development Approach:** Free and Open-Source Technologies  
**Data Storage:** Local Device Storage Only

---

# 1. Product Overview

## 1.1 Product Description

The Personal Screen Time Controller is an Android application designed to monitor, analyse and control daily mobile application usage.

The application will collect app usage statistics, calculate the time spent on individual applications, display usage reports and notify users when their configured application time limits are exceeded.

The application will provide graphical representations of screen time across daily, monthly and yearly periods.

## 1.2 Product Objective

The primary objectives are:

- Monitor application-wise screen time.
- Understand daily mobile usage patterns.
- View historical usage statistics.
- Set individual time limits for applications.
- Receive notifications when configured limits are exceeded.
- Identify applications where usage exceeds the configured limits.
- Encourage healthier mobile usage habits.

## 1.3 Target Users

Individuals who want to monitor and manage their personal smartphone usage.

---

# 2. Technology Stack

| Component | Technology |
|---|---|
| Android development | Java |
| Android IDE | Android Studio |
| Frontend | Angular |
| Android UI integration | WebView |
| Native Android integration | Java Android APIs |
| Usage tracking | UsageStatsManager |
| Local database | SQLite |
| Database access | Android SQLite APIs |
| Charts | Free Angular chart library |
| Notifications | Android NotificationManager |
| Background monitoring | Android-approved background mechanisms |
| Version control | Git and GitHub |
| Deployment | Signed APK |

**Architecture decision:** Angular will provide the dashboard and reports. Java will handle Android-specific functionality such as usage tracking, notifications and permissions.

The Angular application will communicate with the Java layer through a controlled WebView JavaScript bridge.

No backend server is required for Version 1.

---

# 3. Functional Requirements

## FR-01: Application Usage Monitoring

The application shall:

1. Retrieve application usage statistics using Android UsageStatsManager.
2. Identify applications used on the device.
3. Calculate the usage duration of individual applications.
4. Record application usage sessions with start and end times where available.
5. Maintain daily usage records.
6. Update usage information when the application is opened.
7. Handle device restarts and application permission changes.

**Expected output:**
- Application name.
- Application icon.
- Package name.
- Total usage duration.
- Usage session start time.
- Usage session end time.

## FR-02: Dashboard

The application shall provide a dashboard displaying:

- Total screen time for the selected period.
- Most-used applications.
- Application-wise usage duration.
- Configured application limits.
- Applications that have exceeded their limits.

The dashboard shall provide a clear summary of mobile usage.

## FR-03: Screen Time Graphs

The application shall provide three reporting options.

### Daily View
- Display usage for the selected date.
- Show application-wise screen time.
- Display total daily usage.
- Show usage distribution through a graph.

### Monthly View
- Display daily usage trends for the selected month.
- Show application-wise monthly usage.
- Identify high-usage days.

### Yearly View
- Display monthly usage trends.
- Show application-wise yearly usage.
- Identify months with the highest screen time.

The user shall be able to switch between daily, monthly and yearly reports.

## FR-04: Application Usage History

The application shall provide a detailed usage history.

Required information:

| Field | Description |
|---|---|
| Application name | Name of the application |
| Date | Date of usage |
| Start time | Usage session start |
| End time | Usage session end |
| Duration | Total session duration |

Users shall be able to view historical application usage.

Note: Android usage events have platform-dependent reporting limitations. Session boundaries must be reconstructed from available events and should not be presented as perfectly accurate when data is incomplete.

## FR-05: Application Time Limit Configuration

Users shall be able to configure individual application time limits.

Example:

| Application | Daily Limit |
|---|---:|
| YouTube | 60 minutes |
| Instagram | 30 minutes |
| Chrome | 45 minutes |
| LeetCode | 120 minutes |

Requirements:

1. Users can select an installed application.
2. Users can configure its daily usage limit.
3. Users can modify or remove an existing limit.
4. Limits shall reset according to the device's local calendar day.
5. Usage shall be compared against the configured limit.

## FR-06: Usage Limit Notifications

The application shall monitor configured limits and generate notifications.

Expected behaviour:

- Notify when an application reaches its configured limit.
- Notify when usage exceeds its configured limit.
- Avoid repeatedly sending unnecessary notifications.
- Allow users to configure notification preferences.

Example:

YouTube daily limit: 60 minutes.

Actual usage: 75 minutes.

Expected notification:

"You have exceeded your YouTube daily usage limit by 15 minutes."

Notifications are reminders only. Version 1 will not forcibly block applications.

## FR-07: Limit Monitoring Graph

A separate graph shall display application-wise limit compliance.

Colour requirements:

- Green: Usage is within the configured limit.
- Red: Usage has exceeded the configured limit.

Example:

| Application | Limit | Actual Usage | Status |
|---|---:|---:|---|
| YouTube | 60 min | 45 min | Green |
| Instagram | 30 min | 40 min | Red |
| Chrome | 45 min | 45 min | Green |
| LeetCode | 120 min | 150 min | Red |

The graph shall support daily, monthly and yearly reporting.

For monthly and yearly reports, the application shall display limit compliance by day or month as appropriate.

## FR-08: Application Settings

The application shall provide:

- Usage Access permission status.
- Notification permission status.
- Configured application limits.
- Notification preferences.
- Data management options.
- Clear usage history option.
- Application information.

---

# 4. Non-Functional Requirements

## NFR-01: Performance

- Dashboard should load quickly.
- Usage calculations should not unnecessarily affect device performance.
- Database operations should be efficient.
- Background monitoring should minimize battery consumption.

## NFR-02: Reliability

- Usage information should remain available after application restarts.
- Historical data should be retained locally.
- Application should handle permission revocation.
- Monitoring should recover when the application is reopened.

## NFR-03: Usability

- Simple and intuitive dashboard.
- Easy navigation between reporting periods.
- Clear graphical representation.
- Consistent green and red status indicators.

## NFR-04: Compatibility

- Support the agreed Android version range.
- Handle Android permission changes.
- Support different screen sizes.

---

# 5. Security Requirements

| ID | Security Requirement |
|---|---|
| SEC-01 | Request only necessary Android permissions. |
| SEC-02 | Obtain explicit user consent for Usage Access. |
| SEC-03 | Store application data in private app storage. |
| SEC-04 | Protect encryption keys using Android Keystore. |
| SEC-05 | Do not transmit personal usage information externally. |
| SEC-06 | Do not collect contacts, SMS, call logs or location. |
| SEC-07 | Provide an option to delete stored usage information. |
| SEC-08 | Protect the WebView JavaScript bridge and expose only necessary methods. |
| SEC-09 | Use HTTPS if external communication is introduced in future versions. |
| SEC-10 | Scan third-party dependencies for known vulnerabilities. |
| SEC-11 | Sign the release APK. |
| SEC-12 | Protect sensitive settings using optional biometric or PIN authentication. |

---

# 6. Data Management

All Version 1 data shall be stored locally.

Proposed database tables:

### 6.1 Application Details

- application_id
- package_name
- application_name
- application_icon_reference

### 6.2 Usage History

- usage_id
- package_name
- usage_date
- session_start_time
- session_end_time
- usage_duration

### 6.3 Application Limits

- limit_id
- package_name
- daily_limit_minutes
- created_date
- updated_date
- is_active

### 6.4 Notification History

- notification_id
- package_name
- usage_date
- notification_type
- notification_timestamp

The database shall support historical reporting and limit comparisons.

---

# 7. Application Architecture

The application shall follow a local-first architecture.

**Layer 1 – Presentation Layer**
- Angular dashboard.
- Usage graphs.
- Application history.
- Limit configuration.
- Settings.

**Layer 2 – Android Integration Layer**
- Java Android application.
- UsageStatsManager.
- NotificationManager.
- Permission management.
- Background monitoring.

**Layer 3 – Business Logic Layer**
- Usage duration calculation.
- Daily and monthly aggregation.
- Time limit comparison.
- Notification triggering.
- Usage status calculation.

**Layer 4 – Data Layer**
- SQLite database.
- Usage history.
- Application configuration.
- Notification history.

No external backend or cloud database is required for Version 1.

---

# 8. Constraints and Assumptions

1. Usage Access must be granted manually by the user.
2. Notification permission must be granted for notifications to appear.
3. Android background execution restrictions may affect monitoring frequency.
4. Exact usage-session boundaries depend on available Android usage events.
5. Monitoring after force-stop cannot be guaranteed until the application is started again.
6. The application will initially support one device and one user.
7. Version 1 will not forcibly block applications.
8. All historical reports will depend on locally collected and available usage information.
9. The application will not depend on paid APIs or subscriptions.

---

# 9. Out of Scope – Version 1

The following features are excluded from the initial release:

- Application blocking.
- Parental control.
- Multiple user accounts.
- Cloud synchronization.
- Web dashboard.
- Remote device monitoring.
- AI-powered recommendations.
- Paid APIs.
- Subscription management.
- Play Store publishing.

These features may be considered in future releases.

---

# 10. Testing Requirements

The following scenarios must be tested:

1. Usage Access permission granted.
2. Usage Access permission denied.
3. Usage Access permission revoked.
4. Multiple applications used during the day.
5. Daily usage calculation.
6. Monthly usage aggregation.
7. Yearly usage aggregation.
8. Application time limit configuration.
9. Usage within configured limits.
10. Usage exceeding configured limits.
11. Notification permission denied.
12. Phone restart and monitoring recovery.
13. Application force-stop and reopening.
14. Database persistence.
15. Historical data deletion.
16. WebView JavaScript bridge security.
17. Battery consumption during monitoring.

---

# 11. Acceptance Criteria

Version 1 will be considered ready when:

- The application can retrieve available Android application usage statistics.
- Application-wise usage is displayed correctly.
- Daily, monthly and yearly reports are available.
- Usage history displays available session details.
- Users can configure individual application limits.
- Usage within limits is displayed in green.
- Usage exceeding limits is displayed in red.
- Notifications are generated when limits are exceeded, subject to Android permission and execution restrictions.
- Usage data persists locally.
- Users can delete their stored history.
- No unnecessary external data transmission occurs.
- A signed APK can be installed and tested on the target Android device.

---

# 12. Future Enhancements

Potential features for Version 2:

- AI-powered screen-time analysis.
- Personalized usage recommendations.
- Weekly usage summaries.
- Usage pattern detection.
- Application blocking.
- Optional cloud backup.
- Multi-device support.
- Advanced productivity insights.

---

# 13. Cost Requirements

The project shall use free development tools and open-source technologies.

| Item | Expected Cost |
|---|---:|
| Java | Free |
| Android Studio | Free |
| Angular | Free |
| Spring Boot | Not required in V1 |
| SQLite | Free |
| GitHub Free | Free tier |
| APK generation | Free |
| APK installation | Free |
| Cloud services | Not required |
| Paid AI APIs | Not required |
| Play Store registration | Not required for personal APK installation |

**Target operating cost: ₹0 per month.**

---

# 14. Final Product Goal

Deliver a secure, offline-first Android application that helps users understand their smartphone usage, monitor application-wise screen time, configure daily application limits and improve their digital habits through meaningful reports and notifications.

**End of PRD – Version 1.0**