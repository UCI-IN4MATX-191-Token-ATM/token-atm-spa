import { Component, Input } from '@angular/core';
import { NgIf } from '@angular/common';

@Component({
    selector: 'app-notification-modal',
    templateUrl: './notification-modal.component.html',
    styleUrls: ['./notification-modal.component.sass'],
    imports: [NgIf]
})
export class NotificationModalComponent {
    @Input() message = '';
    @Input() heading = 'Notification';
    @Input() onResolve?: () => void;
}
