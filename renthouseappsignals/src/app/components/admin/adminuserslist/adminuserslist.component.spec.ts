import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdminuserslistComponent } from './adminuserslist.component';

describe('AdminuserslistComponent', () => {
  let component: AdminuserslistComponent;
  let fixture: ComponentFixture<AdminuserslistComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminuserslistComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AdminuserslistComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
