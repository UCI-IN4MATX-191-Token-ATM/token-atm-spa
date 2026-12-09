import { Component, Input, output } from '@angular/core';
import type { Course } from 'app/data/course';

import { TooltipDirective } from 'ngx-bootstrap/tooltip';

@Component({
    selector: 'app-course-info-item',
    templateUrl: './course-info-item.component.html',
    styleUrls: ['./course-info-item.component.sass'],
    imports: [TooltipDirective]
})
export class CourseInfoItemComponent {
    @Input() course: Course | undefined;
    readonly selectCourse = output<Course>();

    onSelectCourse(): void {
        if (!this.course) return;
        this.selectCourse.emit(this.course);
    }
}
