import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProfilAssociation } from './profil-association';

describe('ProfilAssociation', () => {
  let component: ProfilAssociation;
  let fixture: ComponentFixture<ProfilAssociation>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProfilAssociation],
    }).compileComponents();

    fixture = TestBed.createComponent(ProfilAssociation);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
